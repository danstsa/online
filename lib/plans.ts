import { dictionaryWeapon, gunKey, TYPE_NAME, uid } from "./catalog";
import { explicitGunLabel, extractCodeToken, inferTypeFromCode, stripGunLabelNote } from "./parse";
import { normalizePrice } from "./prices";
import type { AddResult, Plan, TypeOverrides } from "./types";

export function overrideType(name: string, table: TypeOverrides) {
  const value = table[gunKey(name)];
  return value && TYPE_NAME[value] && value !== "all" ? value : null;
}

export function chooseType(input: { name?: string; code?: string; hint?: string }, table: TypeOverrides) {
  const forced = overrideType(input.name || "", table);
  if (forced) return forced;
  const inferred = inferTypeFromCode(input.code || "") || inferTypeFromCode(input.name || "");
  if (inferred) return inferred;
  const known = dictionaryWeapon(input.name || "");
  if (known) return known.type;
  if (input.hint && TYPE_NAME[input.hint] && input.hint !== "all") return input.hint;
  return "other";
}

export function suggestType(item: { name?: string; code?: string; type?: string }, table: TypeOverrides) {
  if (overrideType(item.name || "", table)) return null;
  const inferred = inferTypeFromCode(item.code || "") || inferTypeFromCode(item.name || "");
  if (inferred) return inferred;
  const known = dictionaryWeapon(item.name || "");
  return known ? known.type : null;
}

export function codeKey(code: string) {
  const compact = String(code || "").replace(/\s/g, "");
  if (!compact) return "";
  const token = extractCodeToken(compact);
  return (token || compact).toLowerCase();
}

export function findSame(item: { name?: string; code?: string; price?: string }, list: Plan[]) {
  const key = codeKey(item.code || "");
  if (key) return list.find((x) => codeKey(x.code) === key) || null;
  return list.find((x) => x.name === item.name && !codeKey(x.code) && (x.price || "") === (item.price || "")) || null;
}

export function keptType(type: string, name: string, code: string, table: TypeOverrides) {
  if (type && TYPE_NAME[type] && type !== "all") return type;
  return chooseType({ name, code, hint: type }, table);
}

function clonePlan(item: Plan): Plan {
  return { ...item };
}

export function addRows(
  existing: Plan[],
  rows: unknown[],
  table: TypeOverrides,
  deps?: { now?: () => number; makeId?: () => string }
): AddResult {
  const now = deps?.now || (() => Date.now());
  const makeId = deps?.makeId || uid;
  let added = 0;
  let skipped = 0;
  let moved = 0;
  let enriched = 0;
  let changed = false;
  const ids: string[] = [];
  const dupIds: string[] = [];
  const seen = existing.map(clonePlan);

  rows.forEach((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      skipped += 1;
      return;
    }
    const r = raw as Record<string, unknown>;
    if (
      (r.name !== undefined && r.name !== null && typeof r.name !== "string") ||
      (r.type !== undefined && r.type !== null && typeof r.type !== "string") ||
      (r.code !== undefined && r.code !== null && typeof r.code !== "string") ||
      (r.note !== undefined && r.note !== null && typeof r.note !== "string") ||
      (r.price !== undefined && r.price !== null && typeof r.price !== "string" && typeof r.price !== "number") ||
      (r.hipfire !== undefined && r.hipfire !== null && typeof r.hipfire !== "boolean")
    ) {
      skipped += 1;
      return;
    }
    const rawName = typeof r.name === "string" ? r.name : "";
    const rawType = typeof r.type === "string" ? r.type : "";
    const rawCode = typeof r.code === "string" ? r.code : "";
    const rawNote = typeof r.note === "string" ? r.note : "";
    const rawPrice = r.price !== undefined && r.price !== null ? String(r.price) : "";
    const fromText = explicitGunLabel(rawNote) || explicitGunLabel(rawName);
    const known = dictionaryWeapon((fromText && fromText.name) || rawName);
    const name = (fromText && fromText.name) || (known ? known.name : rawName || "未识别");
    const explicit = r.ownGun === true || !!fromText;
    const note = fromText ? stripGunLabelNote(rawNote) : rawNote.trim();
    const hipfire = typeof r.hipfire === "boolean" ? r.hipfire : rawNote.includes("腰射") || rawName.includes("腰射");
    const item: Plan = {
      id: makeId(),
      name,
      type: chooseType({ name, code: rawCode, hint: (fromText && fromText.type) || rawType }, table),
      code: rawCode.trim(),
      price: normalizePrice(rawPrice),
      note,
      favorite: r.favorite === true,
      hipfire,
      createdAt: now(),
    };
    const same = findSame(item, seen);
    if (same) {
      let didEnrich = false;
      if (explicit && dictionaryWeapon(name) && name !== same.name) {
        same.name = name;
        same.type = overrideType(name, table) || item.type;
        moved += 1;
        changed = true;
      }
      if (item.favorite === true && same.favorite !== true) {
        same.favorite = true;
        changed = true;
      }
      if (item.hipfire === true && same.hipfire !== true) {
        same.hipfire = true;
        changed = true;
      }
      if (!same.price && item.price) {
        same.price = item.price;
        didEnrich = true;
        changed = true;
      }
      if (!same.note && item.note) {
        same.note = item.note;
        didEnrich = true;
        changed = true;
      }
      if (didEnrich) enriched += 1;
      skipped += 1;
      if (same.id && !dupIds.includes(same.id)) dupIds.push(same.id);
      return;
    }
    seen.push(item);
    ids.push(item.id);
    added += 1;
    changed = true;
  });

  return { items: seen, added, skipped, ids, dupIds, moved, enriched, changed };
}

export function reclassifyStored(items: Plan[], table: TypeOverrides) {
  let changed = 0;
  const next = items.map((item) => {
    try {
      const before = [item.name, item.type, item.note].join("\n");
      const fromNote = explicitGunLabel(item.note);
      const knownName = dictionaryWeapon(item.name);
      const picked = fromNote || (knownName ? { name: knownName.name, type: knownName.type } : null);
      if (!(picked && picked.name)) {
        return item;
      }
      const updated: Plan = {
        ...item,
        name: picked.name,
        type: overrideType(picked.name, table) || picked.type || item.type || "other",
        note: fromNote ? stripGunLabelNote(item.note) : item.note,
      };
      if (before !== [updated.name, updated.type, updated.note].join("\n")) changed += 1;
      return updated;
    } catch {
      return item;
    }
  });
  return { items: next, changed };
}

export function applyKnownTypes(items: Plan[], table: TypeOverrides) {
  let changed = 0;
  const next = items.map((item) => {
    const forced = overrideType(item.name, table);
    if (forced) {
      if (item.type !== forced) {
        changed += 1;
        return { ...item, type: forced };
      }
      return item;
    }
    if (item.type && item.type !== "other") return item;
    const suggested = suggestType(item, table);
    if (suggested && suggested !== "other" && suggested !== item.type) {
      changed += 1;
      return { ...item, type: suggested };
    }
    return item;
  });
  return { items: next, changed };
}

export function retypeUnlocked(items: Plan[], table: TypeOverrides) {
  let changed = 0;
  const next = items.map((item) => {
    const suggested = suggestType(item, table);
    if (!suggested || suggested === item.type) return item;
    changed += 1;
    return { ...item, type: suggested };
  });
  return { items: next, changed };
}

export function rememberType(name: string, type: string, items: Plan[], table: TypeOverrides) {
  const key = gunKey(name);
  if (!key || !TYPE_NAME[type] || type === "all") return { items, typeOverrides: table };
  const nextTable = { ...table, [key]: type };
  const nextItems = items.map((item) => (gunKey(item.name) === key ? { ...item, type } : item));
  return { items: nextItems, typeOverrides: nextTable };
}

export function mergeMessage(result: { added: number; skipped: number; moved: number; enriched?: number }, verb: string) {
  const enriched = result.enriched || 0;
  if (!result.added && result.skipped) {
    let base = result.moved
      ? `已有该改枪码，已把 ${result.moved} 套归到对应的枪`
      : result.skipped === 1
        ? "已有该改枪码"
        : `已有 ${result.skipped} 条相同改枪码，未重复添加`;
    if (enriched) base += `，已补全 ${enriched} 条价格/备注`;
    return { undo: false, text: base };
  }
  if (result.added) {
    let base = `新增 ${result.added} 条改枪码`;
    if (result.moved) base += `，${result.moved} 套已归到对应的枪`;
    else if (result.skipped) base += `，跳过 ${result.skipped} 条已有`;
    if (enriched) base += `，补全 ${enriched} 条价格/备注`;
    base += "，Ctrl+Z 可撤回";
    return { undo: true, text: base };
  }
  return { undo: false, text: `${verb} ${result.added} 套方案` };
}
