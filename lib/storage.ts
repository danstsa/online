import {
  BACKUP_AT_KEY,
  BACKUP_SNOOZE_KEY,
  FORTNIGHT,
  GUN_FAV_KEY,
  SEED_KEY,
  SEED_TEXT,
  SEED_VERSION,
  SEED_VERSION_KEY,
  STORAGE_KEY,
  TYPE_OVERRIDE_KEY,
} from "./catalog";
import { addRows, applyKnownTypes, reclassifyStored } from "./plans";
import { parseBulk } from "./parse";
import type { GunFavorites, Plan, TypeOverrides } from "./types";

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function readPlans(storage: KeyValueStore): Plan[] {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item))
      .map((item) => {
        const note = typeof item.note === "string" ? item.note : "";
        const hipfire = typeof item.hipfire === "boolean" ? item.hipfire : note.includes("腰射") ? true : undefined;
        return {
          id: typeof item.id === "string" ? item.id : "",
          name: typeof item.name === "string" ? item.name : "未识别",
          type: typeof item.type === "string" ? item.type : "other",
          code: typeof item.code === "string" ? item.code : "",
          price: typeof item.price === "string" ? item.price : "",
          note,
          favorite: item.favorite === true,
          ...(hipfire !== undefined ? { hipfire } : {}),
          createdAt: typeof item.createdAt === "number" && Number.isFinite(item.createdAt) ? item.createdAt : 0,
        };
      });
  } catch {
    return [];
  }
}

export function writePlans(storage: KeyValueStore, items: Plan[]) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function readRecord(storage: KeyValueStore, key: string): Record<string, unknown> {
  try {
    const data = JSON.parse(storage.getItem(key) || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return data as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function readGunFavorites(storage: KeyValueStore): GunFavorites {
  const data = readRecord(storage, GUN_FAV_KEY);
  const table: GunFavorites = {};
  Object.entries(data).forEach(([name, on]) => {
    if (name && on === true) table[name] = true;
  });
  return table;
}

export function readTypeOverrides(storage: KeyValueStore): TypeOverrides {
  const data = readRecord(storage, TYPE_OVERRIDE_KEY);
  const table: TypeOverrides = {};
  Object.entries(data).forEach(([key, type]) => {
    if (key && typeof type === "string") table[key] = type;
  });
  return table;
}

export function writeJson(storage: KeyValueStore, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function appliedSeedVersion(storage: KeyValueStore) {
  const current = storage.getItem(SEED_VERSION_KEY);
  if (current) return Number(current) || 0;
  if (storage.getItem(SEED_KEY)) return 1;
  return 0;
}

export function backupIsDue(storage: KeyValueStore, itemCount: number, now = Date.now()) {
  if (!itemCount) return false;
  const at = Number(storage.getItem(BACKUP_AT_KEY) || 0);
  if (at && now - at <= FORTNIGHT) return false;
  const snooze = Number(storage.getItem(BACKUP_SNOOZE_KEY) || 0);
  return !(snooze && now < snooze);
}

export function markBackedUp(storage: KeyValueStore, now = Date.now()) {
  try {
    storage.setItem(BACKUP_AT_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

export function snoozeBackup(storage: KeyValueStore, now = Date.now()) {
  try {
    storage.setItem(BACKUP_SNOOZE_KEY, String(now + FORTNIGHT));
    return true;
  } catch {
    return false;
  }
}

export type BootResult = {
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
  unsaved: boolean;
  toast: string | null;
};

export function bootFromStorage(storage: KeyValueStore): BootResult {
  let items = readPlans(storage);
  const gunFavorites = readGunFavorites(storage);
  const typeOverrides = readTypeOverrides(storage);
  let unsaved = false;
  let seedAdded = 0;
  let fixed = 0;
  let retyped = 0;
  try {
    if (appliedSeedVersion(storage) < SEED_VERSION) {
      const seeded = addRows(items, parseBulk(SEED_TEXT), typeOverrides);
      items = seeded.items;
      seedAdded = seeded.added;
      if (writePlans(storage, items)) {
        storage.setItem(SEED_VERSION_KEY, String(SEED_VERSION));
      } else {
        unsaved = true;
      }
    }
    const reclass = reclassifyStored(items, typeOverrides);
    items = reclass.items;
    fixed = reclass.changed;
    if (fixed && !writePlans(storage, items)) unsaved = true;
    const known = applyKnownTypes(items, typeOverrides);
    items = known.items;
    retyped = known.changed;
    if (retyped && !writePlans(storage, items)) unsaved = true;
  } catch {
    /* 与旧页一样，启动失败时保留已经放进内存的结果 */
  }
  let toast: string | null = null;
  if (seedAdded) toast = `已同步新增 ${seedAdded} 套官方方案`;
  else if (fixed) toast = `已自动归类 ${fixed} 套方案`;
  else if (retyped) toast = `已自动归类 ${retyped} 套方案`;
  return { items, gunFavorites, typeOverrides, unsaved, toast };
}
