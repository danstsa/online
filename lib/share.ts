import { gunKey, SHARE_LIMIT, SHARE_PREFIX, TYPE_NAME } from "./catalog";
import { backupPayload } from "./backup";
import type { GunFavorites, Plan, TypeOverrides } from "./types";

export function shareRecord(item: Partial<Plan>) {
  const type = item.type && TYPE_NAME[item.type] && item.type !== "all" ? item.type : "other";
  return {
    name: String(item.name || ""),
    type,
    code: String(item.code || ""),
    price: String(item.price || ""),
    note: String(item.note || ""),
    favorite: item.favorite === true,
  };
}

export function encodeShare(items: Partial<Plan>[]) {
  const json = JSON.stringify(items.map(shareRecord));
  return SHARE_PREFIX + btoa(unescape(encodeURIComponent(json))).replace(/=+$/, "");
}

export function decodeShare(text: string) {
  const raw = String(text || "").trim();
  if (!raw.startsWith(SHARE_PREFIX)) return null;
  try {
    let b64 = raw.slice(SHARE_PREFIX.length).replace(/-/g, "+").replace(/_/g, "/");
    b64 += "=".repeat((4 - (b64.length % 4)) % 4);
    const json = decodeURIComponent(escape(atob(b64)));
    const data = JSON.parse(json);
    if (!Array.isArray(data) || !data.length) return null;
    return data.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("row");
      return shareRecord(row);
    });
  } catch {
    return null;
  }
}

export function shareTooLong(code: string) {
  return code.length > SHARE_LIMIT;
}

export function readableShare(item: Partial<Plan>) {
  const bits = [item.name || "未识别"];
  const meta = [item.note, item.price].filter(Boolean).join(" · ");
  if (meta) bits.push(meta);
  if (item.code) bits.push(item.code);
  return bits.join("\n");
}

export function partialShareFile(items: Plan[], gunFavorites: GunFavorites, typeOverrides: TypeOverrides) {
  const favs: GunFavorites = {};
  const types: TypeOverrides = {};
  items.forEach((item) => {
    if (gunFavorites[item.name] === true) favs[item.name] = true;
    const key = gunKey(item.name);
    if (typeOverrides[key]) types[key] = typeOverrides[key];
  });
  return backupPayload(items, favs, types);
}
