import { BACKUP_VERSION, SHARE_PREFIX, TYPE_NAME } from "./catalog";
import type { BackupFile, GunFavorites, Plan, TypeOverrides } from "./types";

export type PasteKind =
  | { kind: "share"; text: string }
  | { kind: "bad-json" }
  | { kind: "bad-shape" }
  | { kind: "backup"; data: BackupFile }
  | { kind: "rows"; data: unknown[] }
  | { kind: "codes"; text: string };

export function isBackup(data: unknown): data is BackupFile {
  return !!(data && typeof data === "object" && !Array.isArray(data) && Array.isArray((data as BackupFile).items));
}

export function classifyPaste(text: string): PasteKind {
  const trimmed = String(text || "").trim();
  if (trimmed.startsWith(SHARE_PREFIX)) return { kind: "share", text: trimmed };
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    let data: unknown;
    try {
      data = JSON.parse(trimmed);
    } catch {
      return { kind: "bad-json" };
    }
    if (Array.isArray(data)) return { kind: "rows", data };
    if (isBackup(data)) return { kind: "backup", data };
    return { kind: "bad-shape" };
  }
  return { kind: "codes", text: trimmed };
}

function isValidImportRow(row: unknown): row is Record<string, unknown> {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const r = row as Record<string, unknown>;
  const textKeys = ["id", "name", "type", "code", "note"] as const;
  for (const key of textKeys) {
    if (r[key] !== undefined && r[key] !== null && typeof r[key] !== "string") return false;
  }
  if (r.price !== undefined && r.price !== null && typeof r.price !== "string" && typeof r.price !== "number") return false;
  if (r.favorite !== undefined && r.favorite !== null && typeof r.favorite !== "boolean") return false;
  if (r.hipfire !== undefined && r.hipfire !== null && typeof r.hipfire !== "boolean") return false;
  return typeof r.code === "string" || typeof r.name === "string";
}

export function rowsFrom(data: unknown) {
  if (Array.isArray(data)) return data.filter(isValidImportRow);
  if (isBackup(data)) return data.items.filter(isValidImportRow);
  return null;
}

export function mergeGunFavorites(current: GunFavorites, incoming: unknown): GunFavorites {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return current;
  const table = { ...current };
  Object.entries(incoming as Record<string, unknown>).forEach(([name, on]) => {
    if (name && on === true) table[name] = true;
  });
  return table;
}

export function mergeTypeOverrides(current: TypeOverrides, incoming: unknown): TypeOverrides {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return current;
  const table = { ...current };
  Object.entries(incoming as Record<string, unknown>).forEach(([key, type]) => {
    if (!key || table[key] || typeof type !== "string" || !TYPE_NAME[type] || type === "all") return;
    table[key] = type;
  });
  return table;
}

export function backupPayload(items: Plan[], gunFavorites: GunFavorites, typeOverrides: TypeOverrides, exportedAt = new Date().toISOString()): BackupFile {
  return {
    version: BACKUP_VERSION,
    exportedAt,
    items,
    gunFavorites,
    typeOverrides,
  };
}

export function backupName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `delta-gun-codes-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export function inventorySummary(items: Plan[], gunFavorites: GunFavorites) {
  return {
    plans: items.length,
    guns: new Set(items.map((item) => item.name)).size,
    planFavorites: items.filter((item) => item.favorite === true).length,
    gunFavorites: Object.values(gunFavorites).filter((on) => on === true).length,
  };
}

export function formatSummary(items: Plan[], gunFavorites: GunFavorites) {
  const summary = inventorySummary(items, gunFavorites);
  return `校验：方案 ${summary.plans}，独立枪名 ${summary.guns}，方案收藏 ${summary.planFavorites}，枪组收藏 ${summary.gunFavorites}`;
}
