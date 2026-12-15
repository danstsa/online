import { CATEGORY_SUFFIX, dictionaryWeapon, escapeRe, findWeapon, WEAPONS } from "./catalog";
import { extractPrice, normalizePrice, stripPrice } from "./prices";
import type { ParsedRow } from "./types";

export function isSeparator(line: string) {
  const s = String(line || "").trim();
  if (!s) return true;
  return /^[-–—=_*~.]{1,}$/.test(s);
}

export function looksLikeCode(line: string) {
  const s = line.trim();
  if (isSeparator(s)) return false;
  if (s.length < 8) return false;
  if (/(价格|造价|备注|压枪|适合|推荐)/.test(s) && s.length < 40) return false;
  const compact = s.replace(/\s/g, "");
  const alnum = compact.replace(/[-_+=\/]/g, "");
  if (alnum.length < 6) return false;
  return /^[A-Za-z0-9_\-+=\/]{8,}$/.test(compact);
}

export function extractCodeToken(text: string) {
  const s = String(text || "").replace(/`/g, "");
  if (!s.trim()) return "";
  const long = [...s.matchAll(/[A-Za-z0-9]{16,}/g)];
  if (long.length) return long[long.length - 1][0];
  const compact = s.trim().replace(/\s/g, "");
  if (looksLikeCode(compact)) return compact.replace(/[-_+=\/]/g, "").length >= 8 ? compact : "";
  const fallback = [...s.matchAll(/[A-Za-z0-9_\-+=\/]{8,}/g)]
    .map((m) => m[0])
    .filter((tok) => {
      const alnum = tok.replace(/[-_+=\/]/g, "");
      return alnum.length >= 8 && /[A-Za-z]/.test(alnum) && /\d/.test(alnum);
    });
  return fallback.length ? fallback[fallback.length - 1] : "";
}

export function joinNoteParts(...parts: unknown[]) {
  const out: string[] = [];
  const seen = new Set<string>();
  parts.flatMap((p) => String(p || "").split(/\s*·\s*/)).forEach((part) => {
    const t = String(part || "").trim();
    if (!t || isSeparator(t) || seen.has(t)) return;
    seen.add(t);
    out.push(t);
  });
  return out.join(" · ");
}

export function isCommentLine(line: string) {
  return /^\s*#/.test(String(line || ""));
}

export function isNoteOnlyLine(line: string) {
  const s = String(line || "").trim();
  if (!s) return false;
  if (extractCodeToken(s)) return false;
  if (/^(屏注|备注|说明)\s*[:：]/.test(s)) return true;
  if (/^P\.?\s*S\.?\s*[:.：]/i.test(s)) return true;
  if (/^P\.?\s*S\./i.test(s)) return true;
  return false;
}

export function normalizeHeader(line: string) {
  return line.replace(/[*＊]/g, "").replace(/[（(][^）)]*[）)]/g, "").trim();
}

export function inferTypeFromCode(code: string) {
  const text = String(code || "").replace(/\s+/g, "").toLowerCase();
  if (!text) return null;
  const keywords: [string, string][] = [
    ["精确射手步枪", "dmr"],
    ["精确射手", "dmr"],
    ["紧凑突击步枪", "ar"],
    ["突击步枪", "ar"],
    ["战斗步枪", "ar"],
    ["射手步枪", "dmr"],
    ["狙击步枪", "sr"],
    ["通用机枪", "lmg"],
    ["轻机枪", "lmg"],
    ["冲锋枪", "smg"],
    ["霰弹枪", "sg"],
    ["杠杆式步枪", "dmr"],
    ["杠杆步枪", "dmr"],
    ["手枪", "pistol"],
    ["复合弓", "other"],
  ];
  for (const [word, type] of keywords) {
    if (text.includes(word.toLowerCase())) return type;
  }
  return null;
}

export function splitWeaponAndType(label: string) {
  const text = String(label || "").trim();
  if (!text) return null;
  const inferred = inferTypeFromCode(text);
  for (const [cat, type] of CATEGORY_SUFFIX) {
    if (text.endsWith(cat)) {
      const bare = text.slice(0, -cat.length).trim();
      const known = dictionaryWeapon(bare);
      return { name: known ? known.name : bare, type: known ? known.type : inferred || type };
    }
  }
  const known = dictionaryWeapon(text);
  if (known) return { name: known.name, type: inferred || known.type };
  if (inferred) return { name: text, type: inferred };
  return { name: text, type: "other" };
}

export function resolveWeaponLabel(label: string) {
  const text = String(label || "").replace(/[*＊]/g, "").trim();
  if (!text) return null;
  const known = dictionaryWeapon(text);
  if (known) return { name: known.name, type: known.type };
  const bare = normalizeHeader(text);
  const split = splitWeaponAndType(bare || text);
  if (split && split.name) {
    const again = dictionaryWeapon(split.name) || dictionaryWeapon(bare);
    if (again) return { name: again.name, type: again.type };
    if (bare !== text || CATEGORY_SUFFIX.some(([cat]) => (bare || text).endsWith(cat))) {
      return { name: split.name, type: split.type };
    }
  }
  if (bare && /^[\w.\-\u4e00-\u9fa5 ]{2,24}$/.test(bare)) {
    const w = dictionaryWeapon(bare) || findWeapon(bare);
    if (w) return { name: w.name, type: w.type };
  }
  return null;
}

export function parseGunHeader(line: string) {
  const raw = String(line || "").trim();
  if (!raw || isCommentLine(raw) || isSeparator(raw)) return null;
  if (extractCodeToken(raw)) return null;
  if (raw.includes("·") || /烽火地带/.test(raw) || /提交/.test(raw)) return null;
  if (isNoteOnlyLine(raw)) return null;
  if (/^(通用改枪码|改枪码|配件码|方案码|代码)\s*[:：]/i.test(raw)) return null;

  let left = raw;
  let tierNote = "";
  const pipe = raw.match(/^(.+?)\s*[|｜]\s*(.+)$/);
  if (pipe) {
    left = pipe[1].trim();
    tierNote = pipe[2].trim();
  }

  const starred = left.replace(/[*＊]/g, "").trim();
  const bare = normalizeHeader(starred);
  const hasSuffix = CATEGORY_SUFFIX.some(([cat]) => bare.endsWith(cat) || starred.replace(/[（(][^）)]*[）)]/g, "").trim().endsWith(cat));
  const resolved = resolveWeaponLabel(starred);
  if (!resolved) return null;

  if (!pipe && !hasSuffix) {
    const title = bare || starred;
    if (!/^[\w.\-\u4e00-\u9fa5 ]{1,24}$/.test(title)) return null;
    const tokens = [resolved.name, ...(WEAPONS.find((w) => w.name === resolved.name)?.aliases || [])];
    const exact = tokens.some((tok) => title.toLowerCase() === String(tok).toLowerCase());
    const near = title.length <= resolved.name.length + 4;
    if (!exact && !near) return null;
    if (/[，。！？；、]/.test(title) || /不如|直接|建议|可以|还是|不要/.test(title)) return null;
  }

  return { name: resolved.name, type: resolved.type, tierNote };
}

export function stripZoneLabel(text: string) {
  return String(text || "")
    .replace(/[-–—\s]*烽火地带[-–—\s]*$/i, "")
    .replace(/[-–—:：\s]+$/g, "")
    .trim();
}

export function weaponFromLineLabel(planName: string) {
  const raw = String(planName || "").trim();
  if (!raw) return null;
  const zoneMatch = raw.match(/^(.*?)[-–—\s]*烽火地带/i);
  const zone = !!zoneMatch;
  const label = zone ? zoneMatch[1].replace(/[-–—:：\s]+$/g, "").trim() : stripZoneLabel(raw);
  if (!label) return zone ? { name: "", type: "other", named: false, zone: true } : null;
  const known = dictionaryWeapon(label);
  if (known) return { name: known.name, type: known.type, named: true, zone };
  const split = splitWeaponAndType(label);
  if (split && split.name) {
    const again = dictionaryWeapon(split.name);
    if (again) return { name: again.name, type: again.type, named: true, zone };
  }
  const catOnly = CATEGORY_SUFFIX.find(([cat]) => label === cat);
  if (catOnly) return { name: "", type: catOnly[1], named: false, zone: true };
  if (zone && split && split.type && split.type !== "other") {
    return { name: split.name || "", type: split.type, named: !!split.name, zone: true };
  }
  return null;
}

export function parseShareLine(line: string, current: { name?: string; type?: string } | null) {
  const m = line.match(/^(.*?)\s*·\s*(?:(\d+(?:\.\d+)?)\s*([wW万])\s+)?(?:(.+?)-烽火地带-)?([A-Za-z0-9]{16,})\s*[—\-]?\s*$/);
  if (!m) return null;
  let note = (m[1] || "").trim();
  if (isSeparator(note) || note === "—" || note === "-") note = "";
  const price = m[2] ? normalizePrice(m[2] + (m[3] || "")) : "";
  const label = (m[4] || "").trim();
  const parsed = label ? splitWeaponAndType(label) : current;
  const name = (parsed && parsed.name) || (current && current.name) || "未识别";
  const type = (parsed && parsed.type) || (current && current.type) || "other";
  return { name, type, code: m[5], price, note };
}

export function parsePlanLine(line: string, current: { name?: string; type?: string; tierNote?: string } | null) {
  const raw = String(line || "").trim();
  if (!raw || isCommentLine(raw) || isSeparator(raw)) return null;

  const share = parseShareLine(raw, current);
  if (share) return share;

  const labeled = raw.match(/^(?:通用改枪码|改枪码|配件码|方案码|代码)\s*[:：]\s*(.+)$/i);
  let code = "";
  let rest = raw;
  if (labeled) {
    code = extractCodeToken(labeled[1]) || labeled[1].replace(/`/g, "").trim();
    rest = "";
  } else {
    code = extractCodeToken(raw);
    if (!code) return null;
    rest = raw.replace(/`/g, "");
    const at = rest.lastIndexOf(code);
    if (at >= 0) rest = (rest.slice(0, at) + rest.slice(at + code.length)).trim();
    rest = rest.replace(/[:：\-–—]+\s*$/, "").trim();
  }
  if (!code || isSeparator(code)) return null;

  const price = extractPrice(raw);
  let planName = stripPrice(rest)
    .replace(/^(?:通用改枪码|改枪码|配件码|方案码|代码)\s*[:：]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (planName && (looksLikeCode(planName) || planName === code)) planName = "";

  const fromLine = weaponFromLineLabel(planName);
  let name = "";
  let type = "";
  let ownGun = false;
  if (fromLine && fromLine.named) {
    ownGun = true;
    name = fromLine.name;
    type = fromLine.type;
    const tokens = [fromLine.name, ...(WEAPONS.find((w) => w.name === fromLine.name)?.aliases || [])];
    let leftover = planName;
    tokens.slice().sort((a, b) => b.length - a.length).forEach((tok) => {
      leftover = leftover.replace(new RegExp(escapeRe(tok), "i"), " ");
    });
    if (fromLine.zone) {
      CATEGORY_SUFFIX.forEach(([cat]) => {
        leftover = leftover.replace(new RegExp(escapeRe(cat), "g"), " ");
      });
    }
    leftover = leftover.replace(/[-–—|｜]/g, " ").replace(/烽火地带/g, " ").replace(/\s+/g, " ").trim();
    planName = leftover.length > 1 ? leftover : "";
  } else if (fromLine && fromLine.zone) {
    ownGun = true;
    name = "未识别";
    type = fromLine.type || "other";
    planName = "";
  } else if (current && current.name) {
    name = current.name;
    type = current.type || "";
  }
  if (!name) name = "未识别";
  if (!type) type = "other";
  const tier = !ownGun && current ? current.tierNote : "";
  const note = joinNoteParts(planName, tier);
  return { name, type, code, price: price || "", note, ownGun };
}

export function parseZoneLine(line: string) {
  const raw = String(line || "").trim();
  const m = raw.match(/^(.+?)-烽火地带-([A-Za-z0-9]{8,})\s*$/);
  if (!m) return null;
  const label = m[1].trim();
  const code = m[2];
  const known = dictionaryWeapon(label);
  if (known) return { name: known.name, type: known.type, code, price: "", note: "", ownGun: true };
  const split = splitWeaponAndType(label);
  if (split && split.name) {
    const again = dictionaryWeapon(split.name);
    if (again) return { name: again.name, type: again.type, code, price: "", note: "", ownGun: true };
    if (split.type && split.type !== "other") return { name: split.name, type: split.type, code, price: "", note: "", ownGun: true };
  }
  const cat = CATEGORY_SUFFIX.find(([word]) => label === word);
  if (cat) return { name: "未识别", type: cat[1], code, price: "", note: "", ownGun: true };
  return { name: "未识别", type: "other", code, price: "", note: "", ownGun: true };
}

export function explicitGunLabel(text: string) {
  const raw = String(text || "").trim();
  if (!raw || raw.length > 80 || /不如|直接玩|建议|可以|还是|不要/.test(raw)) return null;
  const zone = raw.match(/^(.+?)-烽火地带/);
  const label = (zone ? zone[1] : raw).replace(/[·｜]/g, " ").trim();
  if (!label) return null;
  const known = dictionaryWeapon(label);
  const hasSuffix = CATEGORY_SUFFIX.some(([cat]) => label === cat || label.endsWith(cat));
  if (known && (zone || hasSuffix)) return { name: known.name, type: known.type };
  if (known) {
    const tokens = [known.name, ...(known.aliases || [])];
    if (tokens.some((tok) => label.toLowerCase() === String(tok).toLowerCase())) return { name: known.name, type: known.type };
  }
  return null;
}

export function stripGunLabelNote(note: string) {
  const picked = explicitGunLabel(note);
  if (!picked) return String(note || "").trim();
  let text = String(note || "").replace(/-?\s*烽火地带\s*/g, " ");
  const weapon = WEAPONS.find((w) => w.name === picked.name);
  const tokens = [picked.name, ...((weapon && weapon.aliases) || [])].filter(Boolean).sort((a, b) => b.length - a.length);
  tokens.forEach((tok) => {
    if (tok.length < 2) return;
    text = text.split(tok).join(" ");
    text = text.split(String(tok).toLowerCase()).join(" ");
  });
  CATEGORY_SUFFIX.forEach(([cat]) => {
    text = text.split(cat).join(" ");
  });
  return text.replace(/[·｜]/g, " ").replace(/\s+/g, " ").trim();
}

export function parseBulk(text: string): ParsedRow[] {
  const cleaned = text.replace(/\r/g, "").trim();
  if (!cleaned) return [];
  if (cleaned.startsWith("[") || cleaned.startsWith("{")) {
    try {
      const data = JSON.parse(cleaned);
      const arr = Array.isArray(data) ? data : data.items || [];
      return arr.map((r: ParsedRow) => {
        const note = r.note || "";
        const hipfire = typeof r.hipfire === "boolean" ? r.hipfire : note.includes("腰射");
        return {
          name: r.name || "未识别",
          type: r.type || (findWeapon(r.name || "") || {}).type || "other",
          code: r.code || "",
          price: normalizePrice(r.price || ""),
          note,
          hipfire,
        };
      });
    } catch {
      /* fall through to line parser */
    }
  }

  const entries: ParsedRow[] = [];
  let current: { name: string; type: string; tierNote: string } | null = null;
  let lastEntry: ParsedRow | null = null;
  let pendingNote = "";

  const pushEntry = (row: ParsedRow | null, rawLine = "") => {
    if (!row || !row.code || isSeparator(row.code)) return;
    const note = row.note || "";
    const item: ParsedRow = {
      name: row.name || "未识别",
      type: row.type || "other",
      code: row.code,
      price: normalizePrice(row.price || ""),
      note,
      ownGun: row.ownGun === true,
      hipfire: row.hipfire === true || rawLine.includes("腰射") || note.includes("腰射"),
    };
    entries.push(item);
    lastEntry = item;
    current = {
      name: item.name,
      type: item.type,
      tierNote: current && current.name === item.name ? current.tierNote || "" : "",
    };
  };

  const appendNote = (line: string) => {
    if (!lastEntry) return;
    let note = String(line || "").trim();
    note = note.replace(/^(屏注|备注|说明)\s*[:：]\s*/, "");
    note = note.replace(/^P\.?\s*S\.?\s*[:.：]\s*/i, "");
    note = note.trim();
    if (!note || isSeparator(note)) return;
    lastEntry.note = joinNoteParts(lastEntry.note, note);
    if (note.includes("腰射")) lastEntry.hipfire = true;
  };

  const rawLines = cleaned.split("\n");
  for (const raw of rawLines) {
    const line = raw.trim();
    if (isCommentLine(line)) continue;
    if (isSeparator(line)) continue;

    const zoneLine = parseZoneLine(line);
    if (zoneLine) {
      if (pendingNote) {
        zoneLine.note = joinNoteParts(pendingNote, zoneLine.note);
        pendingNote = "";
      }
      pushEntry(zoneLine, line);
      continue;
    }

    const header = parseGunHeader(line);
    if (header) {
      pendingNote = "";
      current = { name: header.name, type: header.type, tierNote: header.tierNote || "" };
      continue;
    }

    const plan = parsePlanLine(line, current);
    if (plan) {
      if (pendingNote) {
        plan.note = joinNoteParts(pendingNote, plan.note);
        pendingNote = "";
      }
      pushEntry(plan, line);
      continue;
    }

    if (/^(?!屏注|备注|说明)([^:：]{1,12})[：:]$/.test(line)) {
      pendingNote = joinNoteParts(pendingNote, line.replace(/[：:]\s*$/, "").trim());
      continue;
    }

    if (isNoteOnlyLine(line) || (lastEntry && !extractCodeToken(line))) {
      if (lastEntry) {
        appendNote(line);
        continue;
      }
    }
  }

  return entries.filter((e) => e.code);
}
