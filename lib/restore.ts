import { dictionaryWeapon, gunKey, TYPE_NAME, uid } from "./catalog";
import { keptType } from "./plans";
import { normalizePrice } from "./prices";
import type { BackupFile, GunFavorites, Plan, Snapshot, TypeOverrides } from "./types";

export function restoreFromBackup(
  data: BackupFile,
  tableForKept: TypeOverrides,
  deps?: { now?: () => number; makeId?: () => string }
): { items: Plan[]; gunFavorites: GunFavorites; typeOverrides: TypeOverrides } {
  const now = deps?.now || (() => Date.now());
  const makeId = deps?.makeId || uid;
  const seenIds = new Set<string>();
  const items = data.items
    .filter((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) return false;
      const r = row as unknown as Record<string, unknown>;
      return (
        (r.name === undefined || r.name === null || typeof r.name === "string") &&
        (r.type === undefined || r.type === null || typeof r.type === "string") &&
        (r.code === undefined || r.code === null || typeof r.code === "string") &&
        (r.note === undefined || r.note === null || typeof r.note === "string") &&
        (r.id === undefined || r.id === null || typeof r.id === "string") &&
        (r.price === undefined || r.price === null || typeof r.price === "string" || typeof r.price === "number") &&
        (r.hipfire === undefined || r.hipfire === null || typeof r.hipfire === "boolean")
      );
    })
    .map((row) => {
      const known = dictionaryWeapon(row.name || "");
      const name = known ? known.name : String(row.name || "").trim() || "未识别";
      const code = String(row.code || "").trim();
      const note = String(row.note || "").trim();
      const hipfire = typeof row.hipfire === "boolean" ? row.hipfire : note.includes("腰射") ? true : undefined;
      let id = row.id ? String(row.id) : makeId();
      while (seenIds.has(id)) id = makeId();
      seenIds.add(id);
      return {
        id,
        name,
        type: keptType(row.type || "", name, code, tableForKept),
        code,
        price: normalizePrice(row.price ?? ""),
        note,
        favorite: row.favorite === true,
        ...(hipfire !== undefined ? { hipfire } : {}),
        createdAt: typeof row.createdAt === "number" && Number.isFinite(row.createdAt) ? row.createdAt : now(),
      };
    });
  const gunFavorites: GunFavorites = {};
  if (data.gunFavorites && typeof data.gunFavorites === "object" && !Array.isArray(data.gunFavorites)) {
    Object.entries(data.gunFavorites).forEach(([name, on]) => {
      if (name && on === true) gunFavorites[name] = true;
    });
  }
  const typeOverrides: TypeOverrides = {};
  if (data.typeOverrides && typeof data.typeOverrides === "object" && !Array.isArray(data.typeOverrides)) {
    Object.entries(data.typeOverrides).forEach(([key, type]) => {
      if (key && TYPE_NAME[type] && type !== "all") typeOverrides[key] = type;
    });
  }
  return { items, gunFavorites, typeOverrides };
}

export function cloneSnapshot(items: Plan[], gunFavorites: GunFavorites, typeOverrides: TypeOverrides): Snapshot {
  return {
    items: items.map((item) => ({ ...item })),
    gunFavorites: { ...gunFavorites },
    typeOverrides: { ...typeOverrides },
  };
}

export function removalEntries(items: Plan[], ids: string[]) {
  const idSet = new Set(ids);
  const entries: { index: number; item: Plan }[] = [];
  items.forEach((item, index) => {
    if (idSet.has(item.id)) entries.push({ index, item: { ...item } });
  });
  return entries;
}

export { gunKey };
