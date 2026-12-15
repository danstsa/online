import crypto from "crypto";
import { freshTrash } from "./trash";
import type { GunFavorites, Plan, TrashEntry, TypeOverrides } from "./types";

const SNAPSHOT_KEY = "delta:workbench:snapshot:v1";

export type CloudSnapshot = {
  version: 1;
  updatedAt: number;
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
  trash: TrashEntry[];
};

function redisConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  return url && token ? { url, token } : null;
}

export function isCloudConfigured() {
  return redisConfig() !== null;
}

function asPlan(value: unknown): Plan | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Partial<Plan>;
  const id = typeof item.id === "string" ? item.id : "";
  if (!id) return null;
  return {
    id,
    name: typeof item.name === "string" ? item.name : "未识别",
    type: typeof item.type === "string" ? item.type : "other",
    code: typeof item.code === "string" ? item.code : "",
    price: typeof item.price === "string" ? item.price : "",
    note: typeof item.note === "string" ? item.note : "",
    favorite: item.favorite === true,
    ...(typeof item.hipfire === "boolean" ? { hipfire: item.hipfire } : {}),
    createdAt: typeof item.createdAt === "number" && Number.isFinite(item.createdAt) ? item.createdAt : 0,
  };
}

function asFavs(value: unknown): GunFavorites {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: GunFavorites = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k && v === true) out[k] = true;
  }
  return out;
}

function asTypes(value: unknown): TypeOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: TypeOverrides = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k && typeof v === "string") out[k] = v;
  }
  return out;
}

function asTrash(value: unknown, now = Date.now()): TrashEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: TrashEntry[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const record = row as Partial<TrashEntry>;
    const item = asPlan(record.item);
    const deletedAt = Number(record.deletedAt);
    if (!item || !Number.isFinite(deletedAt)) continue;
    entries.push({ item, deletedAt, index: Number(record.index) || 0 });
  }
  return freshTrash(entries, now);
}

export function normalizeSnapshot(raw: unknown, now = Date.now()): CloudSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.items)) return null;
  const items = data.items.map(asPlan).filter((item): item is Plan => item !== null);
  const updatedAt = typeof data.updatedAt === "number" && Number.isFinite(data.updatedAt) ? data.updatedAt : now;
  return {
    version: 1,
    updatedAt,
    items,
    gunFavorites: asFavs(data.gunFavorites),
    typeOverrides: asTypes(data.typeOverrides),
    trash: asTrash(data.trash, now),
  };
}

async function redisCommand<T = unknown>(command: unknown[]): Promise<T | null> {
  const cfg = redisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash Redis error: ${res.status}`);
  }
  const payload = (await res.json()) as { result?: T; error?: string };
  if (payload.error) {
    throw new Error(payload.error);
  }
  return (payload.result ?? null) as T | null;
}

export async function readCloudSnapshot(): Promise<CloudSnapshot | null> {
  const raw = await redisCommand<string | null>(["GET", SNAPSHOT_KEY]);
  if (!raw) return null;
  try {
    return normalizeSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function writeCloudSnapshot(snapshot: CloudSnapshot): Promise<void> {
  await redisCommand(["SET", SNAPSHOT_KEY, JSON.stringify(snapshot)]);
}

/**
 * Prevent unauthenticated PUT sync from permanently deleting non-expired trash entries.
 * Only entries restored back into incomingItems can leave trash via PUT; permanent deletion
 * must go through POST /api/guns/purge with the purge password.
 */
export function mergeProtectedTrash(
  existingTrash: TrashEntry[],
  incomingItems: Plan[],
  incomingTrash: TrashEntry[],
  now = Date.now(),
): TrashEntry[] {
  const activeItemIds = new Set(incomingItems.map((item) => item.id));
  const incomingMap = new Map(incomingTrash.map((entry) => [entry.item.id, entry]));
  for (const entry of freshTrash(existingTrash, now)) {
    if (!activeItemIds.has(entry.item.id) && !incomingMap.has(entry.item.id)) {
      incomingMap.set(entry.item.id, entry);
    }
  }
  return freshTrash([...incomingMap.values()], now);
}

export function isPurgePasswordConfigured(): boolean {
  return Boolean((process.env.GUN_PURGE_PASSWORD || "").trim());
}

export function verifyPurgePassword(input: string): boolean {
  const expected = (process.env.GUN_PURGE_PASSWORD || "").trim();
  if (!expected) return false;
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
