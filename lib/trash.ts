import { TRASH_KEY, TRASH_TTL } from "./catalog";
import type { KeyValueStore } from "./storage";
import type { Plan, TrashEntry } from "./types";

function asPlan(value: unknown): Plan | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Partial<Plan>;
  const id = String(item.id || "");
  if (!id) return null;
  return {
    id,
    name: String(item.name || ""),
    type: String(item.type || "other"),
    code: String(item.code || ""),
    price: String(item.price || ""),
    note: String(item.note || ""),
    favorite: item.favorite === true,
    ...(typeof item.hipfire === "boolean" ? { hipfire: item.hipfire } : {}),
    createdAt: Number(item.createdAt) || 0,
  };
}

export function freshTrash(entries: TrashEntry[], now: number) {
  return entries.filter((entry) => now - entry.deletedAt < TRASH_TTL);
}

export function readTrash(storage: KeyValueStore, now = Date.now()) {
  let parsed: unknown = [];
  try {
    parsed = JSON.parse(storage.getItem(TRASH_KEY) || "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const entries: TrashEntry[] = [];
  parsed.forEach((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return;
    const record = row as Partial<TrashEntry>;
    const item = asPlan(record.item);
    const deletedAt = Number(record.deletedAt);
    if (!item || !Number.isFinite(deletedAt)) return;
    entries.push({ item, deletedAt, index: Number(record.index) || 0 });
  });
  const fresh = freshTrash(entries, now);
  if (fresh.length !== parsed.length) writeTrash(storage, fresh);
  return fresh;
}

export function writeTrash(storage: KeyValueStore, entries: TrashEntry[]) {
  try {
    storage.setItem(TRASH_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function stashPlans(entries: TrashEntry[], additions: { item: Plan; index: number }[], now: number) {
  const incoming = new Map(
    additions.map((row) => [row.item.id, { item: { ...row.item }, deletedAt: now, index: row.index } satisfies TrashEntry])
  );
  return [...incoming.values(), ...entries.filter((entry) => !incoming.has(entry.item.id))];
}

export function dropTrash(entries: TrashEntry[], ids: Iterable<string>) {
  const set = new Set(ids);
  return entries.filter((entry) => !set.has(entry.item.id));
}
