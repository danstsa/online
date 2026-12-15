import { TYPE_NAME, TYPE_ORDER } from "./catalog";
import { priceValue } from "./prices";
import type { GunFavorites, Plan, PriceBand, ViewState } from "./types";

export function inPriceBand(item: { price?: string }, band: PriceBand) {
  if (band === "all") return true;
  const value = priceValue(item.price || "");
  if (band === "none") return value < 0;
  if (value < 0) return false;
  if (band === "low") return value < 300000;
  if (band === "mid") return value >= 300000 && value <= 600000;
  if (band === "high") return value > 600000;
  return true;
}

export function itemMatchesQuery(item: Plan, query: string) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  return [item.name, item.code, item.price, item.note, TYPE_NAME[item.type]].join(" ").toLowerCase().includes(q);
}

export function filterPlans(items: Plan[], view: ViewState, gunFavs: GunFavorites) {
  const q = view.query.trim().toLowerCase();
  return items.filter((it) => {
    if (view.category !== "all" && it.type !== view.category) return false;
    if (view.favOnly && it.favorite !== true && gunFavs[it.name] !== true) return false;
    if (view.hipfireOnly && it.hipfire !== true) return false;
    if (!inPriceBand(it, view.priceBand)) return false;
    if (!q) return true;
    return [it.name, it.code, it.price, it.note, TYPE_NAME[it.type]].join(" ").toLowerCase().includes(q);
  });
}

export function isFiltering(view: ViewState) {
  return view.category !== "all" || view.favOnly || !!view.hipfireOnly || view.priceBand !== "all" || !!view.query.trim();
}

export function groupPlans(items: Plan[], gunFavs: GunFavorites) {
  const groups = new Map<string, Plan[]>();
  items.forEach((it) => {
    const key = it.type + "::" + it.name;
    const list = groups.get(key);
    if (list) list.push(it);
    else groups.set(key, [it]);
  });
  groups.forEach((list) =>
    list.sort((a, b) => {
      const fav = Number(b.favorite === true) - Number(a.favorite === true);
      if (fav) return fav;
      return priceValue(b.price) - priceValue(a.price);
    })
  );
  return [...groups.entries()]
    .sort((a, b) => {
      const sepA = a[0].indexOf("::");
      const sepB = b[0].indexOf("::");
      const ta = a[0].slice(0, sepA);
      const tb = b[0].slice(0, sepB);
      const na = a[1][0]?.name || a[0].slice(sepA + 2);
      const nb = b[1][0]?.name || b[0].slice(sepB + 2);
      const d = TYPE_ORDER.indexOf(ta) - TYPE_ORDER.indexOf(tb);
      if (d !== 0) return d;
      const fa = gunFavs[na] === true ? 0 : 1;
      const fb = gunFavs[nb] === true ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return na.localeCompare(nb, "zh");
    })
    .map(([key, list]) => {
      const splitAt = key.indexOf("::");
      const type = key.slice(0, splitAt);
      const name = list[0]?.name || key.slice(splitAt + 2);
      return { key, type, name, list };
    });
}

export function statusText(items: Plan[], visible: Plan[], view: ViewState) {
  if (visible.length) {
    return view.favOnly ? "收藏的枪在本分类置顶；同枪里收藏方案再按价格从高到低" : "同枪多套方案按价格从高到低排列";
  }
  if (view.favOnly) return "点枪名星标可把该枪置顶本分类；点方案星标只在同枪方案里置顶。";
  return "粘贴改枪码后按回车生成，重复的不会添加";
}

export function emptyCopy(items: Plan[], view: ViewState, gunFavs: GunFavorites) {
  const anyFav = items.some((it) => it.favorite === true || gunFavs[it.name] === true);
  if (view.favOnly) {
    return {
      title: anyFav ? "没有匹配的收藏" : "还没有收藏",
      text: anyFav ? "换个分类、价格或关键词，或清除筛选。" : "点枪名星标可把该枪置顶本分类；点方案星标只在同枪方案里置顶。",
    };
  }
  return {
    title: items.length ? "没有匹配结果" : "还没有改枪码",
    text: items.length ? "换个关键词、分类或价格，或清除筛选。" : "把改枪码贴到顶部输入框，按回车生成。",
  };
}

export function ensureVisible(targets: Plan[], view: ViewState, gunFavs: GunFavorites) {
  const notes: string[] = [];
  const next: ViewState = { ...view };
  const hiddenByCategory = targets.some((item) => next.category !== "all" && item.type !== next.category);
  if (hiddenByCategory) {
    const types = new Set(targets.map((item) => item.type));
    if (types.size === 1) {
      next.category = [...types][0];
      notes.push(`已切换到${TYPE_NAME[next.category] || "该分类"}，以显示该方案`);
    } else {
      next.category = "all";
      notes.push("已切换到全部，以显示该方案");
    }
  }
  if (next.query && targets.some((item) => !itemMatchesQuery(item, next.query))) {
    next.query = "";
    notes.push("已清空搜索，以显示该方案");
  }
  if (next.priceBand !== "all" && targets.some((item) => !inPriceBand(item, next.priceBand))) {
    next.priceBand = "all";
    notes.push("已取消价格筛选，以显示该方案");
  }
  if (next.favOnly && targets.some((item) => item.favorite !== true && gunFavs[item.name] !== true)) {
    next.favOnly = false;
    notes.push("已退出只看收藏，以显示该方案");
  }
  if (next.hipfireOnly && targets.some((item) => item.hipfire !== true)) {
    next.hipfireOnly = false;
    notes.push("已退出只看腰射，以显示该方案");
  }
  return { view: next, notes };
}

export function categoryCounts(items: Plan[]) {
  const counts: Record<string, number> = {};
  counts.all = items.length;
  items.forEach((it) => {
    counts[it.type] = (counts[it.type] || 0) + 1;
  });
  return counts;
}
