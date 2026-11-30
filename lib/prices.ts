export function priceValue(p: string | null | undefined) {
  const m = String(p || "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return -1;
  const n = Number(m[1]);
  if (/k/i.test(String(p))) return n * 1000;
  return n * 10000;
}

export function displayPrice(p: string | null | undefined): { text: string; unit: string; empty: boolean; raw: boolean } {
  if (!p) return { text: "未标价", unit: "", empty: true, raw: false };
  const m = String(p).match(/^(\d+(?:\.\d+)?)([wWkK万千])?$/);
  if (!m) return { text: String(p), unit: "", empty: false, raw: true };
  const unit = m[2] ? String(m[2]).toLowerCase() : "";
  const label = unit === "w" || unit === "万" ? "万" : unit === "k" || unit === "千" ? "千" : "";
  return { text: m[1], unit: label, empty: false, raw: false };
}

export function normalizePrice(raw: unknown) {
  if (!raw) return "";
  const text = String(raw).trim();
  if (!text) return "";
  const m = text.match(/(\d+(?:\.\d+)?)\s*([wWkK万千])?/);
  if (!m) return text;
  const n = m[1];
  const u = (m[2] || "").toLowerCase();
  if (u === "w" || u === "万") return n + "w";
  if (u === "k" || u === "千") return n + "k";
  if (Number(n) >= 10000) {
    const w = Number(n) / 10000;
    return (Number.isInteger(w) ? String(w) : w.toFixed(1)) + "w";
  }
  return n + (u || "");
}

export function extractPrice(text: string) {
  const labeled = text.match(/(?:价格|造价|价|price|cost)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*([wWkK万千])?/i);
  if (labeled) return normalizePrice(labeled[1] + (labeled[2] || ""));
  const unit = text.match(/(\d+(?:\.\d+)?)\s*([wW万])/);
  if (unit) return normalizePrice(unit[0]);
  return "";
}

export function stripPrice(text: string) {
  return text
    .replace(/(?:价格|造价|价|price|cost)\s*[:：]?\s*\d+(?:\.\d+)?\s*[wWkK万千]?/gi, " ")
    .replace(/\b\d+(?:\.\d+)?\s*[wW万]\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
