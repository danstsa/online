import assert from "node:assert/strict";
import test from "node:test";
import { rowsFrom } from "./backup";
import { SEED_VERSION_KEY, STORAGE_KEY } from "./catalog";
import { ensureVisible, filterPlans, groupPlans, isFiltering } from "./filters";
import { parseBulk } from "./parse";
import { addRows } from "./plans";
import { displayPrice, normalizePrice } from "./prices";
import { restoreFromBackup } from "./restore";
import { bootFromStorage, readPlans, writePlans } from "./storage";
import { dropTrash, readTrash, stashPlans, writeTrash } from "./trash";
import type { BackupFile, Plan } from "./types";

function memoryStore(opts?: { failOnKey?: string }) {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      if (opts?.failOnKey && key === opts.failOnKey) {
        throw new Error("QuotaExceededError");
      }
      map.set(key, String(value));
    },
  };
}

test("bootFromStorage does not mark seed version when writePlans fails (quota)", () => {
  const store = memoryStore({ failOnKey: STORAGE_KEY });
  const first = bootFromStorage(store);
  assert.equal(first.unsaved, true);
  assert.equal(store.getItem(SEED_VERSION_KEY), null);

  // Next boot with healthy storage can still seed properly
  const healthy = memoryStore();
  const second = bootFromStorage(healthy);
  assert.equal(second.unsaved, false);
  assert.ok(second.items.length > 0);
  assert.ok(healthy.getItem(SEED_VERSION_KEY) !== null);
});

test("rowsFrom and addRows reject malformed nested object fields", () => {
  const payload = [
    { name: { unexpected: true }, code: "VALID123456" },
    { name: "AKM", code: { nested: 1 } },
    { name: "M4A1", code: "GOODCODE1234", note: { bad: true } },
    { name: "MP5", code: "GOODCODE5678", price: "25w", note: "稳稳压枪" },
  ];
  const rows = rowsFrom(payload);
  assert.ok(rows !== null);
  assert.equal(rows.length, 1);
  assert.equal((rows[0] as { name: string }).name, "MP5");

  const merged = addRows([], payload, {});
  assert.equal(merged.added, 1);
  assert.equal(merged.items[0].name, "MP5");
  assert.equal(typeof merged.items[0].name, "string");
});

test("readPlans and restoreFromBackup sanitize corrupted entries safely", () => {
  const store = memoryStore();
  store.setItem(
    STORAGE_KEY,
    JSON.stringify([
      null,
      "bad-string",
      { name: { obj: true }, code: "ABC" },
      { id: "p1", name: "AKM", type: "ar", code: "CODE1", price: "10w", note: "ok", favorite: true, createdAt: 10 },
    ])
  );
  const plans = readPlans(store);
  assert.equal(plans.length, 2);
  assert.equal(plans[0].name, "未识别");
  assert.equal(plans[1].name, "AKM");

  const backup: BackupFile = {
    version: 1,
    exportedAt: "2026-12-12T00:00:00Z",
    items: [
      { id: "x", name: { bad: 1 } as unknown as string, type: "ar", code: "C1", price: "", note: "", favorite: false, createdAt: 1 },
      { id: "y", name: "M4A1", type: "ar", code: "C2", price: "30w", note: "满改", favorite: true, createdAt: 2 },
    ],
    gunFavorites: { M4A1: true },
    typeOverrides: { M4A1: "ar" },
  };
  const restored = restoreFromBackup(backup, {});
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0].name, "M4A1");
});

test("trash stash/drop and quota failure leave main plans & trash consistent", () => {
  const planA: Plan = {
    id: "id-a",
    name: "AKM",
    type: "ar",
    code: "CODE-A",
    price: "20w",
    note: "A",
    favorite: false,
    createdAt: 1,
  };
  const store = memoryStore({ failOnKey: "delta-gun-trash-v1" });
  assert.equal(writePlans(store, [planA]), true);

  // Simulate trash write failure -> caller rolls back plans
  const now = Date.now();
  const trashed = stashPlans([], [{ index: 0, item: planA }], now);
  const trashOk = writeTrash(store, trashed);
  assert.equal(trashOk, false);
  assert.equal(readTrash(store, now).length, 0);

  // Healthy store supports stash and drop
  const healthy = memoryStore();
  assert.equal(writeTrash(healthy, trashed), true);
  assert.equal(readTrash(healthy, now).length, 1);
  const dropped = dropTrash(trashed, ["id-a"]);
  assert.equal(dropped.length, 0);
});

test("bare number prices default to w/万 while preserving explicit units and blank", () => {
  assert.equal(normalizePrice("22"), "22w");
  assert.equal(normalizePrice(" 22.5 "), "22.5w");
  assert.equal(normalizePrice("22w"), "22w");
  assert.equal(normalizePrice("22万"), "22w");
  assert.equal(normalizePrice("500k"), "500k");
  assert.equal(normalizePrice(""), "");
  assert.equal(normalizePrice("   "), "");
  assert.deepEqual(displayPrice("30"), { text: "30", unit: "万", empty: false, raw: false });
  assert.deepEqual(displayPrice("22w"), { text: "22", unit: "万", empty: false, raw: false });
});

test("addRows sets changed=true when duplicate code upgrades name or favorite", () => {
  const existing: Plan[] = [
    {
      id: "p1",
      name: "未识别",
      type: "other",
      code: "DUPCODE-123",
      price: "20w",
      note: "",
      favorite: false,
      createdAt: 1,
    },
  ];
  const merged = addRows(existing, [{ name: "AKM", code: "DUPCODE-123", favorite: true }], {});
  assert.equal(merged.added, 0);
  assert.equal(merged.changed, true);
  assert.equal(merged.items[0].name, "AKM");
  assert.equal(merged.items[0].favorite, true);

  const unchanged = addRows(merged.items, [{ name: "AKM", code: "DUPCODE-123" }], {});
  assert.equal(unchanged.added, 0);
  assert.equal(unchanged.changed, false);
});

test("restoreFromBackup deduplicates duplicate ids and rejects non-string/number price", () => {
  const backup: BackupFile = {
    version: 1,
    exportedAt: "2026-12-12T00:00:00Z",
    items: [
      { id: "bad-row", name: "AKM", type: "ar", code: "C0", price: { bad: true } as unknown as string, note: "", favorite: false, createdAt: 1 },
      { id: "dup", name: "AKM", type: "ar", code: "C1", price: "20", note: "", favorite: false, createdAt: 1 },
      { id: "dup", name: "M4A1", type: "ar", code: "C2", price: 25 as unknown as string, note: "", favorite: false, createdAt: 2 },
    ],
    gunFavorites: {},
    typeOverrides: {},
  };
  const restored = restoreFromBackup(backup, {});
  assert.equal(restored.items.length, 2);
  assert.notEqual(restored.items[0].id, restored.items[1].id);
  assert.equal(restored.items[0].price, "20w");
  assert.equal(restored.items[1].price, "25w");
});

test("groupPlans handles :: inside gun names without truncating suffix", () => {
  const plans: Plan[] = [
    { id: "1", name: "AKM::B", type: "ar", code: "C1", price: "", note: "", favorite: false, createdAt: 1 },
    { id: "2", name: "AKM::A", type: "ar", code: "C2", price: "", note: "", favorite: false, createdAt: 2 },
  ];
  const groups = groupPlans(plans, {});
  assert.equal(groups.length, 2);
  assert.equal(groups[0].name, "AKM::A");
  assert.equal(groups[1].name, "AKM::B");
});

test("addRows deduplicates by core 6-prefixed gun code and enriches missing price/note", () => {
  const existing: Plan[] = [
    {
      id: "p1",
      name: "M14",
      type: "dmr",
      code: "6I0G36C09FOHN3PL5Q602",
      price: "",
      note: "",
      favorite: false,
      createdAt: 1,
    },
  ];
  const merged = addRows(
    existing,
    [
      {
        name: "M14",
        type: "dmr",
        code: "M14射手步枪-烽火地带-6I0G36C09FOHN3PL5Q602",
        price: 94,
        note: "50发大弹鼓",
      },
      {
        name: "AKM",
        code: "6G94BCG0FHI6PKF6C3P0U",
        price: null,
        note: null,
      },
    ],
    {}
  );
  assert.equal(merged.added, 1);
  assert.equal(merged.skipped, 1);
  assert.equal(merged.enriched, 1);
  assert.equal(merged.items[0].price, "94w");
  assert.equal(merged.items[0].note, "50发大弹鼓");
  assert.equal(merged.items[1].price, "");
  assert.equal(merged.items[1].note, "");

  const rows = rowsFrom([{ name: "AKM", code: "6G94BCG0FHI6PKF6C3P0U", price: null, note: null }]);
  assert.ok(rows && rows.length === 1);
});

test("parseBulk preserves trailing custom note and price on 烽火地带 lines", () => {
  const rows = parseBulk("腾龙突击步枪-烽火地带-6M8845O092GM55R4NI5DA wjj 52w 棱镜二倍");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "腾龙");
  assert.equal(rows[0].type, "ar");
  assert.equal(rows[0].code, "6M8845O092GM55R4NI5DA");
  assert.equal(rows[0].price, "52w");
  assert.equal(rows[0].note, "wjj 棱镜二倍");

  const plain = parseBulk("腾龙突击步枪-烽火地带-6M8845O092GM55R4NI5DA");
  assert.equal(plain.length, 1);
  assert.equal(plain[0].name, "腾龙");
  assert.equal(plain[0].note, "");
});

test("hipfire detection preserves note text and enriches duplicate codes", () => {
  const rows = parseBulk(
    "M4A1突击步枪-烽火地带-6H1234567890ABCDEF12 35w 激光腰射\nAKM突击步枪-烽火地带-6H1234567890ABCDEF34 28w 稳压"
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].hipfire, true);
  assert.equal(rows[0].note, "激光腰射");
  assert.equal(rows[1].hipfire, false);

  const existing: Plan[] = [
    {
      id: "p-dup",
      name: "M4A1",
      type: "ar",
      code: "6H1234567890ABCDEF12",
      price: "35w",
      note: "旧备注",
      favorite: false,
      createdAt: 1,
    },
  ];
  const merged = addRows(existing, [rows[0]], {});
  assert.equal(merged.added, 0);
  assert.equal(merged.changed, true);
  assert.equal(merged.items[0].hipfire, true);
});

test("readPlans and restoreFromBackup auto-classify legacy hipfire notes without overriding explicit false", () => {
  const store = memoryStore();
  store.setItem(
    STORAGE_KEY,
    JSON.stringify([
      { id: "legacy-hip", name: "MP5", type: "smg", code: "C1", price: "", note: "近战腰射", favorite: false, createdAt: 1 },
      { id: "explicit-ads", name: "MP5", type: "smg", code: "C2", price: "", note: "腰射改回开镜", favorite: false, hipfire: false, createdAt: 2 },
    ])
  );
  const plans = readPlans(store);
  assert.equal(plans[0].hipfire, true);
  assert.equal(plans[1].hipfire, false);

  const backup: BackupFile = {
    version: 1,
    exportedAt: "2026-12-16T00:00:00Z",
    items: [
      { id: "b1", name: "Vector", type: "smg", code: "C3", price: "40w", note: "跑射腰射", favorite: true, createdAt: 1 },
      { id: "b2", name: "Vector", type: "smg", code: "C4", price: "40w", note: "腰射转开镜", favorite: false, hipfire: false, createdAt: 2 },
    ],
    gunFavorites: {},
    typeOverrides: {},
  };
  const restored = restoreFromBackup(backup, {});
  assert.equal(restored.items[0].hipfire, true);
  assert.equal(restored.items[1].hipfire, false);
});

test("filterPlans stacks hipfireOnly with other filters and ensureVisible exits hipfireOnly for non-hipfire targets", () => {
  const items: Plan[] = [
    { id: "1", name: "MP5", type: "smg", code: "C1", price: "25w", note: "激光腰射", favorite: true, hipfire: true, createdAt: 1 },
    { id: "2", name: "MP5", type: "smg", code: "C2", price: "50w", note: "激光腰射", favorite: false, hipfire: true, createdAt: 2 },
    { id: "3", name: "AKM", type: "ar", code: "C3", price: "25w", note: "架点开镜", favorite: true, hipfire: false, createdAt: 3 },
  ];
  const view = { category: "smg", query: "激光", favOnly: true, hipfireOnly: true, priceBand: "low" as const };
  assert.equal(isFiltering(view), true);
  const visible = filterPlans(items, view, {});
  assert.deepEqual(visible.map((item) => item.id), ["1"]);

  const revealed = ensureVisible([items[2]], { category: "all", query: "", favOnly: false, hipfireOnly: true, priceBand: "all" }, {});
  assert.equal(revealed.view.hipfireOnly, false);
  assert.ok(revealed.notes.includes("已退出只看腰射，以显示该方案"));
});
