import catalogData from "./catalog-data.json";
import type { GunFavorites, TypeOverrides } from "./types";

export const STORAGE_KEY = "delta-gun-codes-v1";
export const SEED_KEY = "delta-seed-catalog-v1";
export const SEED_VERSION = 2;
export const SEED_VERSION_KEY = "delta-seed-catalog-version";
export const TYPE_OVERRIDE_KEY = "delta-gun-type-overrides-v1";
export const GUN_FAV_KEY = "delta-gun-favorites-v1";
export const BACKUP_AT_KEY = "delta-last-backup-at-v1";
export const BACKUP_SNOOZE_KEY = "delta-backup-snooze-until-v1";
export const TRASH_KEY = "delta-gun-trash-v1";
export const TRASH_TTL = 7 * 86400000;
export const BACKUP_VERSION = 1;
export const APP_BUILD = "20261121a";
export const SHARE_PREFIX = "DG1:";
export const SHARE_LIMIT = 3500;
export const FORTNIGHT = 14 * 86400000;

export type CatalogWeapon = { type: string; name: string; aliases: string[] };
export type CatalogType = { id: string; name: string };

export const SEED_TEXT = catalogData.seedText;
export const TYPES = catalogData.types as CatalogType[];
export const WEAPONS = catalogData.weapons as CatalogWeapon[];
export const CATEGORY_SUFFIX = catalogData.categorySuffix as [string, string][];
export const TYPE_COLOR = catalogData.typeColor as Record<string, string>;
export const TYPE_NAME: Record<string, string> = Object.fromEntries(TYPES.map((t) => [t.id, t.name]));

export const TYPE_ORDER = TYPES.map((t) => t.id).filter((id) => id !== "all");

export function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function hasToken(text: string, token: string) {
  if (!token) return false;
  if (/[\u4e00-\u9fa5]/.test(token)) return text.toLowerCase().includes(token.toLowerCase());
  const re = new RegExp(`(^|[^a-z0-9])${escapeRe(token)}(?=$|[^a-z0-9])`, "i");
  return re.test(text);
}

export function dictionaryWeapon(text: string): CatalogWeapon | null {
  const raw = String(text || "").replace(/[【】\[\]()（）]/g, " ").trim();
  if (!raw) return null;
  let best: CatalogWeapon | null = null;
  let bestLen = 0;
  for (const w of WEAPONS) {
    const tokens = [w.name, ...w.aliases];
    for (const token of tokens) {
      if (token.length > bestLen && hasToken(raw, token)) {
        best = w;
        bestLen = token.length;
      }
    }
  }
  return best;
}

export function findWeapon(text: string): { type: string; name: string } | null {
  const known = dictionaryWeapon(text);
  if (known) return known;
  const raw = String(text || "").replace(/[【】\[\]()（）]/g, " ").trim();
  const title = raw.match(/^[\w\u4e00-\u9fa5\-_.]{2,20}$/);
  if (title && !/提交/.test(title[0])) return { type: "other", name: title[0] };
  return null;
}

export function gunKey(name: string) {
  return String(name || "").trim().toLowerCase();
}

export function uid() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : String(Date.now() + Math.random());
}

export function emptyFavs(): GunFavorites {
  return {};
}

export function emptyOverrides(): TypeOverrides {
  return {};
}
