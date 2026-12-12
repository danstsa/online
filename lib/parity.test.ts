import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { classifyPaste, formatSummary, isBackup } from "./backup";
import { decodeShare, encodeShare } from "./share";
import { SEED_TEXT } from "./catalog";
import { filterPlans, groupPlans, inPriceBand } from "./filters";
import { addRows, chooseType, codeKey, findSame } from "./plans";
import { parseBulk } from "./parse";
import { displayPrice, normalizePrice, priceValue } from "./prices";
import { bootFromStorage } from "./storage";
import type { Plan } from "./types";

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function memoryStore(): Store {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

function makeEl() {
  const el: Record<string, unknown> = {
    hidden: true,
    textContent: "",
    innerHTML: "",
    value: "",
    className: "",
    href: "",
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild() {},
    remove() {},
    focus() {},
    select() {},
    blur() {},
  };
  Object.defineProperty(el, "onclick", { set() {}, get() { return null; } });
  return el;
}

function loadLegacy() {
  const candidates = [
    `${process.cwd()}/lib/fixtures/legacy-workbench.html`,
    "/Users/danstsa/Desktop/change-gun-size/改枪码.html",
  ];
  let html = "";
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        html = fs.readFileSync(file, "utf8");
        break;
      }
    } catch {
      /* 外部目录不可访问时按需跳过 legacy 对照测试 */
    }
  }
  if (!html) return null;
  const start = html.lastIndexOf("<script>");
  const end = html.lastIndexOf("</script>");
  const script = html.slice(start + 8, end);
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
  };
  const document = {
    getElementById: () => makeEl(),
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    documentElement: { style: { setProperty() {} }, classList: { toggle() {} } },
    addEventListener() {},
    createElement: () => makeEl(),
    body: { appendChild() {} },
  };
  const window = { scrollX: 0, scrollY: 0, innerHeight: 800, addEventListener() {}, visualViewport: null };
  const location = { protocol: "file:", href: "file:///tmp/a.html" };
  const navigator = { userAgent: "node" };
  const fetch = async () => {
    throw new Error("no");
  };
  const fn = new Function(
    "document",
    "window",
    "localStorage",
    "location",
    "navigator",
    "fetch",
    `${script}\nreturn { parseBulk, normalizePrice, priceValue, displayPrice, classifyPaste, encodeShare, decodeShare, addRows, state, gunFavTable, typeOverrideTable, inPriceBand, filtered, chooseType, findSame, codeKey, SEED_TEXT, isBackup, explicitGunLabel };`
  );
  return {
    api: fn(document, window, localStorage, location, navigator, fetch) as Record<string, unknown>,
    localStorage,
  };
}

function sig(row: { name?: string; type?: string; code?: string; price?: string; note?: string; favorite?: boolean; ownGun?: boolean }) {
  return [row.name || "", row.type || "", row.code || "", row.price || "", row.note || "", row.favorite === true ? "1" : "0", row.ownGun === true ? "1" : "0"].join("\u0001");
}

const legacy = loadLegacy();

test("seed catalog parses the same rows as the old page", { skip: !legacy }, () => {
  const oldRows = (legacy!.api.parseBulk as (text: string) => Record<string, string>[])(legacy!.api.SEED_TEXT as string);
  const rows = parseBulk(SEED_TEXT);
  assert.equal(rows.length, oldRows.length);
  rows.forEach((row, index) => {
    assert.equal(sig(row), sig(oldRows[index]), `row ${index} ${row.name} ${row.code}`);
  });
});

test("first boot matches the old page seed result", { skip: !legacy }, () => {
  const booted = bootFromStorage(memoryStore());
  const oldItems = (legacy!.api.state as { items: Plan[] }).items;
  assert.equal(booted.items.length, oldItems.length);
  booted.items.forEach((item, index) => {
    assert.equal(sig(item), sig(oldItems[index]), `item ${index} ${item.name}`);
  });
  assert.equal(booted.toast, `已同步新增 ${booted.items.length} 套官方方案`);
  assert.deepEqual(booted.gunFavorites, {});
  assert.deepEqual(booted.typeOverrides, {});
});

test("price helpers match the old page", { skip: !legacy }, () => {
  const samples = ["", "30", "30w", "30W", "30万", "12k", "12K", "12千", "30000", "15000", "9999", "10000", "12.5万", "abc", "价格: 45万", "约30万", "30千"];
  const oldNorm = legacy!.api.normalizePrice as (value: string) => string;
  const oldValue = legacy!.api.priceValue as (value: string) => number;
  const oldDisplay = legacy!.api.displayPrice as (value: string) => { html: string; empty: boolean };
  for (const sample of samples) {
    assert.equal(normalizePrice(sample), oldNorm(sample), `normalize ${sample}`);
    assert.equal(priceValue(sample), oldValue(sample), `value ${sample}`);
    const view = displayPrice(sample);
    const html = view.empty ? "未标价" : view.raw ? view.text : `${view.text}${view.unit ? `<small>${view.unit}</small>` : ""}`;
    assert.equal(html, oldDisplay(sample).html, `display ${sample}`);
    assert.equal(view.empty, oldDisplay(sample).empty);
  }
});

test("price bands use the same boundaries", { skip: !legacy }, () => {
  const old = legacy!.api.inPriceBand as (item: { price: string }) => boolean;
  const state = legacy!.api.state as { priceBand: string };
  const bands = ["all", "none", "low", "mid", "high"] as const;
  const prices = ["", "29w", "30w", "60w", "60.1w", "30k", "abc"];
  for (const band of bands) {
    state.priceBand = band;
    for (const price of prices) {
      assert.equal(inPriceBand({ price }, band), old({ price }), `${band} ${price}`);
    }
  }
});

test("favorite view keeps every plan of a favorited gun", () => {
  const items = [
    plan("1", "腾龙", "ar", "aaa", "", false),
    plan("2", "腾龙", "ar", "bbb", "10w", true),
    plan("3", "AKM", "ar", "ccc", "20w", true),
    plan("4", "AKM", "ar", "ddd", "5w", false),
  ];
  const visible = filterPlans(items, { category: "all", query: "", favOnly: true, priceBand: "all" }, { 腾龙: true });
  assert.deepEqual(visible.map((item) => item.id), ["1", "2", "3"]);
});

test("plans sort by favorite then price, guns by class then favorite then name", () => {
  const items = [
    plan("1", "腾龙", "ar", "a", "10w", false),
    plan("2", "腾龙", "ar", "b", "50w", false),
    plan("3", "腾龙", "ar", "c", "1w", true),
    plan("4", "AKM", "ar", "d", "20w", false),
    plan("5", "MP5", "smg", "e", "9w", false),
  ];
  const groups = groupPlans(items, { AKM: true });
  assert.deepEqual(
    groups.map((group) => [group.name, group.list.map((item) => item.id)]),
    [
      ["AKM", ["4"]],
      ["腾龙", ["3", "2", "1"]],
      ["MP5", ["5"]],
    ]
  );
});

test("duplicate codes are skipped and an explicit gun name can retarget one", () => {
  const first = addRows([], parseBulk("半改腰射 · 33万 6IUL85K0E91HEBEJES9I1\n"), {});
  const second = addRows(first.items, [{ name: "AKM", type: "ar", code: "6IUL85K0E91HEBEJES9I1", ownGun: true, note: "" }], {});
  assert.equal(second.added, 0);
  assert.equal(second.skipped, 1);
  assert.equal(second.moved, 1);
  assert.equal(second.items[0].name, "AKM");
  assert.equal(findSame({ code: "6IUL85K0E91HEBEJES9I1", name: "", price: "" }, second.items)?.name, "AKM");
  assert.equal(codeKey("AA bb"), "aabb");
});

test("classify, share round-trip and backup shape match", () => {
  assert.equal(classifyPaste("DG1:abcd").kind, "share");
  assert.equal(classifyPaste("{").kind, "bad-json");
  assert.equal(classifyPaste("[]").kind, "rows");
  assert.equal(classifyPaste("{}").kind, "bad-shape");
  assert.equal(classifyPaste("M4A1\n半改 · 10万 ABCDEFGHIJKLMNOP").kind, "codes");
  const backup = { version: 1, exportedAt: "t", items: [], gunFavorites: {}, typeOverrides: {} };
  assert.equal(isBackup(backup), true);
  assert.equal(classifyPaste(JSON.stringify(backup)).kind, "backup");
  const encoded = encodeShare([{ name: "腾龙", type: "ar", code: "ABC", price: "30w", note: "满改", favorite: true }]);
  const decoded = decodeShare(encoded);
  assert.equal(decoded?.[0].name, "腾龙");
  assert.equal(decoded?.[0].note, "满改");
  assert.equal(decoded?.[0].favorite, true);
  assert.equal(decodeShare("DG1:@@@"), null);
  if (legacy) {
    const oldEncode = legacy.api.encodeShare as (items: Plan[]) => string;
    const sample = [{ name: "M4A1", type: "ar", code: "ZZ", price: "1w", note: "备注", favorite: false }];
    assert.equal(encodeShare(sample), oldEncode(sample as Plan[]));
  }
});

test("chooseType prefers a remembered class", () => {
  assert.equal(chooseType({ name: "腾龙", code: "", hint: "smg" }, {}), "ar");
  assert.equal(chooseType({ name: "腾龙", code: "", hint: "smg" }, { 腾龙: "smg" }), "smg");
});

test("summary counts plans, guns and both favorite kinds", () => {
  const text = formatSummary(
    [plan("1", "腾龙", "ar", "a", "", true), plan("2", "腾龙", "ar", "b", "", false), plan("3", "AKM", "ar", "c", "", false)],
    { 腾龙: true, AKM: true, dropped: false }
  );
  assert.equal(text, "校验：方案 3，独立枪名 2，方案收藏 1，枪组收藏 2");
});

test("a later boot does not mix the seed back in", () => {
  const store = memoryStore();
  const first = bootFromStorage(store);
  store.setItem("delta-gun-codes-v1", "[]");
  const second = bootFromStorage(store);
  assert.equal(second.items.length, 0);
  assert.equal(second.toast, null);
  assert.ok(first.items.length > 100);
});

function plan(id: string, name: string, type: string, code: string, price: string, favorite: boolean): Plan {
  return { id, name, type, code, price, note: "", favorite, createdAt: 1 };
}
