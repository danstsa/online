import type { KeyValueStore } from "./storage";
import type { GunFavorites, Plan, TrashEntry, TypeOverrides } from "./types";

export const CLOUD_SYNC_AT_KEY = "delta-gun-cloud-sync-at-v1";

export type CloudStatus = "local" | "syncing" | "synced" | "error";

export type ClientCloudSnapshot = {
  version: 1;
  updatedAt: number;
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
  trash: TrashEntry[];
};

export function readCloudSyncAt(storage: KeyValueStore): number {
  try {
    const val = Number(storage.getItem(CLOUD_SYNC_AT_KEY) || 0);
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function writeCloudSyncAt(storage: KeyValueStore, updatedAt: number) {
  try {
    storage.setItem(CLOUD_SYNC_AT_KEY, String(updatedAt));
  } catch {
    /* ignore storage quota error */
  }
}

export async function fetchCloudSnapshot(): Promise<{
  configured: boolean;
  snapshot: ClientCloudSnapshot | null;
  error?: string;
}> {
  const res = await fetch("/api/guns", { cache: "no-store" });
  const data = (await res.json()) as {
    configured?: boolean;
    snapshot?: ClientCloudSnapshot | null;
    error?: string;
  };
  if (!res.ok) {
    return { configured: data.configured ?? true, snapshot: null, error: data.error || "拉取云端数据失败" };
  }
  return { configured: data.configured === true, snapshot: data.snapshot ?? null };
}

export async function pushCloudSnapshot(payload: {
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
  trash: TrashEntry[];
}): Promise<{ ok: boolean; configured: boolean; updatedAt?: number; trash?: TrashEntry[]; error?: string }> {
  const res = await fetch("/api/guns", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      version: 1,
      updatedAt: Date.now(),
      ...payload,
    }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    configured?: boolean;
    updatedAt?: number;
    trash?: TrashEntry[];
    error?: string;
  };
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      configured: data.configured ?? true,
      error: data.error || "同步云端失败",
    };
  }
  return {
    ok: true,
    configured: true,
    updatedAt: data.updatedAt,
    trash: data.trash,
  };
}

export async function purgeCloudTrash(
  ids: string[],
  password: string,
): Promise<{ ok: boolean; configured: boolean; updatedAt?: number; error?: string }> {
  const res = await fetch("/api/guns/purge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, password }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    configured?: boolean;
    updatedAt?: number;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      configured: data.configured ?? true,
      error: data.error || "彻底删除失败",
    };
  }
  return {
    ok: true,
    configured: true,
    updatedAt: data.updatedAt,
  };
}
