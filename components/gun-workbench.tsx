"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { APP_BUILD, GUN_FAV_KEY, STORAGE_KEY, TRASH_KEY, TYPE_NAME, TYPE_OVERRIDE_KEY } from "@/lib/catalog";
import {
  backupPayload,
  classifyPaste,
  formatSummary,
  isBackup,
  mergeGunFavorites,
  mergeTypeOverrides,
  rowsFrom,
} from "@/lib/backup";
import { copyText, downloadJson, shareOne, syncViewport } from "@/lib/browser";
import { categoryCounts, emptyCopy, ensureVisible, filterPlans, groupPlans, isFiltering, statusText } from "@/lib/filters";
import { addRows, mergeMessage, overrideType, rememberType, retypeUnlocked } from "@/lib/plans";
import { parseBulk } from "@/lib/parse";
import { normalizePrice } from "@/lib/prices";
import { cloneSnapshot, removalEntries, restoreFromBackup } from "@/lib/restore";
import { decodeShare, encodeShare, partialShareFile, shareTooLong } from "@/lib/share";
import { backupIsDue, bootFromStorage, markBackedUp, snoozeBackup, writeJson, writePlans } from "@/lib/storage";
import { dropTrash, freshTrash, readTrash, stashPlans, writeTrash } from "@/lib/trash";
import type { BackupFile, GunFavorites, Plan, PriceBand, RemovalEntry, Snapshot, TrashEntry, TypeOverrides, ViewState } from "@/lib/types";
import { CategoryAside } from "./category-aside";
import { CompareModal } from "./compare-modal";
import { ConfirmModal } from "./confirm-modal";
import { EditModal } from "./edit-modal";
import { FilterToolbar } from "./filter-toolbar";
import { GunBoard } from "./gun-board";
import { HeaderBar } from "./header-bar";
import { QuickAdd } from "./quick-add";
import { ToastBar } from "./toast-bar";
import { TrashBoard } from "./trash-board";

const EMPTY_PLANS: Plan[] = [];

type UndoState = {
  batch: RemovalEntry[] | null;
  snapshot: Snapshot | null;
  added: string[] | null;
  restored: TrashEntry[] | null;
};

const emptyUndo = (): UndoState => ({ batch: null, snapshot: null, added: null, restored: null });

type RedoState =
  | { kind: "stash"; entries: TrashEntry[] }
  | { kind: "insert"; entries: RemovalEntry[] }
  | { kind: "snapshot"; snapshot: Snapshot }
  | { kind: "restore"; entries: TrashEntry[] };

function mergeTrashEntries(current: TrashEntry[], incoming: TrashEntry[]) {
  const map = new Map(incoming.map((entry) => [entry.item.id, { ...entry, item: { ...entry.item } }]));
  return [...map.values(), ...current.filter((entry) => !map.has(entry.item.id))];
}

type ConfirmState = {
  title: string;
  text: string;
  okLabel: string;
  okClass: string;
  altLabel?: string;
  typeValue?: string;
  onOk: (type?: string) => void;
  onAlt?: () => void;
};

type CompareState = {
  title: string;
  note: string;
  items: Plan[];
};

let firstBootToast: string | null | undefined;

function bootClient() {
  if (typeof window === "undefined") {
    return { items: [] as Plan[], gunFavorites: {} as GunFavorites, typeOverrides: {} as TypeOverrides, unsaved: false, toast: null };
  }
  const result = bootFromStorage(localStorage);
  if (firstBootToast === undefined) firstBootToast = result.toast;
  return result;
}

export function GunWorkbench() {
  const boot = useState(bootClient)[0];
  const [items, setItems] = useState<Plan[]>(boot.items);
  const [gunFavs, setGunFavs] = useState<GunFavorites>(boot.gunFavorites);
  const [typeOverrides, setTypeOverrides] = useState<TypeOverrides>(boot.typeOverrides);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [trash, setTrash] = useState<TrashEntry[]>(() => (typeof window === "undefined" ? [] : readTrash(localStorage)));
  const [trashOpen, setTrashOpen] = useState(false);
  const [unsaved, setUnsaved] = useState(boot.unsaved);
  const [stale, setStale] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [summary, setSummary] = useState("");
  const [quick, setQuick] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo: boolean } | null>(() => {
    if (!firstBootToast) return null;
    const text = firstBootToast;
    firstBootToast = null;
    return { text, undo: false };
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [compare, setCompare] = useState<CompareState | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [backupClock, setBackupClock] = useState(0);

  const itemsRef = useRef(items);
  const favRef = useRef(gunFavs);
  const typeRef = useRef(typeOverrides);
  const viewRef = useRef<ViewState>({ category, query, favOnly, priceBand });
  const staleRef = useRef(stale);
  const unsavedRef = useRef(unsaved);
  const undoRef = useRef<UndoState>({ batch: null, snapshot: null, added: null, restored: null });
  const redoRef = useRef<RedoState | null>(null);
  const trashRef = useRef(trash);
  const hoverRef = useRef<string | null>(null);
  const trashOpenRef = useRef(false);
  const askDeleteRef = useRef<(id: string) => void>(() => {});
  const toastTimer = useRef(0);
  const searchTimer = useRef(0);
  const focusTimer = useRef(0);
  const suppressScroll = useRef(false);
  const importMode = useRef<"merge" | "restore">("merge");
  const fileRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const pendingScroll = useRef<{ x: number; y: number; main: number } | null>(null);
  const menuRef = useRef(menuOpen);
  const confirmRef = useRef(confirm);
  const compareRef = useRef(compare);
  const editingRef = useRef(editingId);
  const undoActionRef = useRef<() => void>(() => {});
  const redoActionRef = useRef<() => void>(() => {});
  const exportActionRef = useRef<() => void>(() => {});
  const pasteActionRef = useRef<() => void>(() => {});
  const copyActionRef = useRef<(id: string) => void>(() => {});
  const toastActionRef = useRef<(text: string, undo?: boolean) => void>(() => {});

  const showToast = (text: string, undo = false, keepUndo = false) => {
    if (!undo && !keepUndo) undoRef.current = { batch: null, snapshot: null, added: null, restored: null };
    setToast({ text, undo });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      if (undo) undoRef.current = { batch: null, snapshot: null, added: null, restored: null };
    }, undo ? 6000 : 2200);
  };

  const persistItems = (next: Plan[]) => {
    redoRef.current = null;
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writePlans(localStorage, next);
    setUnsaved(!ok);
    if (!ok) showToast("还没保存到本机，请立即导出");
    setBackupClock((value) => value + 1);
    return ok;
  };

  const commitItems = (next: Plan[]) => {
    itemsRef.current = next;
    setItems(next);
    return persistItems(next);
  };

  const persistFavs = (next: GunFavorites, silent = false) => {
    redoRef.current = null;
    favRef.current = next;
    setGunFavs(next);
    if (staleRef.current) {
      if (!silent) showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeJson(localStorage, GUN_FAV_KEY, next);
    if (!ok) {
      setUnsaved(true);
      if (!silent) showToast("还没保存到本机，枪组收藏请立即导出");
    }
    return ok;
  };

  const persistTypes = (next: TypeOverrides, silent = false) => {
    redoRef.current = null;
    typeRef.current = next;
    setTypeOverrides(next);
    if (staleRef.current) {
      if (!silent) showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeJson(localStorage, TYPE_OVERRIDE_KEY, next);
    if (!ok) {
      setUnsaved(true);
      if (!silent) showToast("还没保存到本机，类型记忆请立即导出");
    }
    return ok;
  };

  const reveal = (ids: string[]) => {
    const targets = ids.map((id) => itemsRef.current.find((item) => item.id === id)).filter((item): item is Plan => !!item);
    if (!targets.length) return [];
    const result = ensureVisible(targets, viewRef.current, favRef.current);
    setCategory(result.view.category);
    setQuery(result.view.query);
    if (!result.view.query) setQueryInput("");
    setFavOnly(result.view.favOnly);
    setPriceBand(result.view.priceBand);
    viewRef.current = result.view;
    setHighlight(ids);
    suppressScroll.current = true;
    const box = document.getElementById("quickAdd");
    if (box && document.activeElement === box) (box as HTMLTextAreaElement).blur();
    window.setTimeout(() => {
      suppressScroll.current = false;
    }, 800);
    return result.notes;
  };

  const finishMerge = (result: ReturnType<typeof addRows>, verb: string, summarize: boolean) => {
    const message = mergeMessage(result, verb);
    const jumpIds = result.added ? result.ids : result.dupIds;
    const notes = jumpIds.length ? reveal(jumpIds) : [];
    const extra = notes.length ? `。${notes.join("。")}` : "";
    let text = message.text + extra;
    if (summarize) {
      const line = formatSummary(result.items, favRef.current);
      setSummary(line);
      text += `。${line}`;
    }
    if (message.undo) undoRef.current = { batch: null, snapshot: null, added: result.ids.slice(), restored: null };
    showToast(text, message.undo);
  };

  const publish = (rows: unknown[], verb: string, summarize: boolean) => {
    const result = addRows(itemsRef.current, rows, typeRef.current);
    commitItems(result.items);
    finishMerge(result, verb, summarize);
    return result;
  };

  const mergePayload = (data: unknown, done?: () => void) => {
    const rows = rowsFrom(data);
    if (!rows) {
      showToast("导入失败：不是方案数组");
      return false;
    }
    let favs = favRef.current;
    let types = typeRef.current;
    if (isBackup(data)) {
      favs = mergeGunFavorites(favs, data.gunFavorites);
      types = mergeTypeOverrides(types, data.typeOverrides);
      persistFavs(favs);
      persistTypes(types);
    }
    if (!rows.length) {
      const line = formatSummary(itemsRef.current, favs);
      setSummary(line);
      showToast(`没有可导入的方案。${line}`);
      done?.();
      return true;
    }
    const result = addRows(itemsRef.current, rows, types);
    commitItems(result.items);
    finishMerge(result, "已导入", true);
    done?.();
    return true;
  };

  const restoreBackup = (data: BackupFile) => {
    if (!isBackup(data)) {
      showToast("导入失败：不是完整备份，没有覆盖本地数据");
      return;
    }
    const snapshot = cloneSnapshot(itemsRef.current, favRef.current, typeRef.current);
    const restored = restoreFromBackup(data, typeRef.current);
    itemsRef.current = restored.items;
    setItems(restored.items);
    const saved = persistItems(restored.items);
    persistFavs(restored.gunFavorites, true);
    persistTypes(restored.typeOverrides, true);
    try {
      markBackedUp(localStorage);
    } catch {
      /* 与旧页一样，记不住备份时间也不中断恢复 */
    }
    setBackupClock((value) => value + 1);
    undoRef.current = { batch: null, snapshot, added: null, restored: null };
    const line = formatSummary(restored.items, restored.gunFavorites);
    setSummary(line);
    const base = saved ? `已恢复 ${restored.items.length} 套方案` : `已恢复 ${restored.items.length} 套，但还没保存到本机`;
    showToast(`${base}。${line}`, true);
  };

  const importRows = (text: string, mode: "merge" | "restore") => {
    const trimmed = String(text || "").trim();
    if (mode === "restore") {
      let data: unknown;
      try {
        data = JSON.parse(trimmed);
      } catch {
        showToast("导入失败：不是合法的 JSON");
        return;
      }
      if (!isBackup(data)) {
        showToast("导入失败：不是完整备份，没有覆盖本地数据");
        return;
      }
      setConfirm({
        title: "用备份恢复",
        text: "这会覆盖本机的方案、枪组收藏和分类记忆。完成后可以撤回。",
        okLabel: "恢复",
        okClass: "btn-danger",
        onOk: () => restoreBackup(data),
      });
      return;
    }
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        const data = JSON.parse(trimmed) as unknown;
        if (!rowsFrom(data)) {
          showToast("导入失败：文件内容需要是方案数组");
          return;
        }
        mergePayload(data);
        return;
      } catch {
        /* 不是合法 JSON，改走文本清单解析 */
      }
    }
    const rows = parseBulk(trimmed);
    if (!rows.length) {
      showToast("没有解析到改枪码");
      return;
    }
    publish(rows, "已导入", true);
  };

  const ingestText = (text: string) => {
    const rows = parseBulk(text);
    if (!rows.length) {
      showToast("没有解析到改枪码");
      return false;
    }
    const result = publish(rows, "已生成", false);
    return result.added > 0 || result.skipped > 0;
  };

  const ingestFromBox = () => {
    const text = quick.trim();
    if (!text) return showToast("先粘贴改枪码");
    const kind = classifyPaste(text);
    if (kind.kind === "bad-json") return showToast("导入失败：不是合法的 JSON");
    if (kind.kind === "bad-shape") return showToast("导入失败：不是方案数组");
    if (kind.kind === "backup") {
      setConfirm({
        title: "发现一份备份",
        text: "合并只添加本地没有的方案，收藏和分类记忆只补充、不删除。恢复会用这份备份覆盖本机方案、枪组收藏和分类记忆，完成后可以撤回。",
        okLabel: "恢复",
        okClass: "btn-danger",
        altLabel: "合并",
        onAlt: () => {
          mergePayload(kind.data, () => setQuick(""));
        },
        onOk: () => {
          restoreBackup(kind.data);
          setQuick("");
        },
      });
      return;
    }
    if (kind.kind === "share") {
      const rows = decodeShare(kind.text);
      if (!rows) return showToast("分享码无法解码，没有写入");
      publish(rows, "已并入分享码", true);
      setQuick("");
      return;
    }
    if (kind.kind === "rows") {
      mergePayload(kind.data, () => setQuick(""));
      return;
    }
    if (ingestText(text)) setQuick("");
  };

  const exportBackup = () => {
    downloadJson(backupPayload(itemsRef.current, favRef.current, typeRef.current));
    markBackedUp(localStorage);
    setBackupClock((value) => value + 1);
    showToast("已导出备份");
  };

  const shareEncoded = async (list: Plan[], label: string) => {
    if (!list.length) return showToast("没有可分享的方案");
    let code = "";
    try {
      code = encodeShare(list);
    } catch {
      downloadJson(partialShareFile(list, favRef.current, typeRef.current));
      showToast("分享码生成失败，已改为下载 JSON");
      return;
    }
    if (shareTooLong(code)) {
      downloadJson(partialShareFile(list, favRef.current, typeRef.current));
      showToast("内容较长，已改为下载 JSON，没有截断");
      return;
    }
    const ok = await copyText(code);
    if (!ok) {
      downloadJson(partialShareFile(list, favRef.current, typeRef.current));
      showToast("复制失败，已改为下载 JSON");
      return;
    }
    showToast(label || "已复制分享码");
  };

  const persistTrash = (next: TrashEntry[]) => {
    redoRef.current = null;
    trashRef.current = next;
    setTrash(next);
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeTrash(localStorage, next);
    if (!ok) showToast("回收站没能保存到本机");
    return ok;
  };

  const applySnapshot = (snap: Snapshot) => {
    const next = cloneSnapshot(snap.items, snap.gunFavorites, snap.typeOverrides);
    itemsRef.current = next.items;
    setItems(next.items);
    persistItems(next.items);
    persistFavs(next.gunFavorites, true);
    persistTypes(next.typeOverrides, true);
  };

  const undo = () => {
    const current = undoRef.current;
    window.clearTimeout(toastTimer.current);
    if (current.restored?.length) {
      const entries = current.restored.map((entry) => ({ ...entry, item: { ...entry.item } }));
      const ids = new Set(entries.map((entry) => entry.item.id));
      undoRef.current = emptyUndo();
      commitItems(itemsRef.current.filter((item) => !ids.has(item.id)));
      persistTrash(mergeTrashEntries(trashRef.current, entries));
      redoRef.current = { kind: "restore", entries };
      setTrashOpen(true);
      setToast(null);
      showToast(`已撤回 ${entries.length} 条恢复`);
      return;
    }
    if (current.added?.length) {
      const entries = removalEntries(itemsRef.current, current.added);
      const ids = new Set(current.added);
      undoRef.current = emptyUndo();
      if (editingRef.current && ids.has(editingRef.current)) setEditingId(null);
      commitItems(itemsRef.current.filter((item) => !ids.has(item.id)));
      redoRef.current = { kind: "insert", entries };
      setToast(null);
      showToast(`已撤回 ${entries.length} 条新增`);
      return;
    }
    if (current.snapshot) {
      const after = cloneSnapshot(itemsRef.current, favRef.current, typeRef.current);
      undoRef.current = emptyUndo();
      applySnapshot(current.snapshot);
      redoRef.current = { kind: "snapshot", snapshot: after };
      setTrashOpen(false);
      setToast(null);
      return;
    }
    if (!current.batch?.length) return;
    const entries = current.batch.slice().sort((a, b) => a.index - b.index);
    const ids = entries.map((entry) => entry.item.id);
    const trashed = trashRef.current.filter((entry) => ids.includes(entry.item.id)).map((entry) => ({ ...entry, item: { ...entry.item } }));
    undoRef.current = emptyUndo();
    const next = itemsRef.current.slice();
    entries.forEach(({ index, item }) => {
      next.splice(Math.min(index, next.length), 0, item);
    });
    commitItems(next);
    persistTrash(dropTrash(trashRef.current, ids));
    redoRef.current = {
      kind: "stash",
      entries: trashed.length ? trashed : entries.map((entry) => ({ item: { ...entry.item }, deletedAt: Date.now(), index: entry.index })),
    };
    setTrashOpen(false);
    setToast(null);
    const notes = reveal(ids);
    if (notes.length) showToast(notes.join("。"));
  };

  const redo = () => {
    const action = redoRef.current;
    if (!action) return;
    window.clearTimeout(toastTimer.current);
    if (action.kind === "stash") {
      const ids = action.entries.map((entry) => entry.item.id);
      const idSet = new Set(ids);
      if (editingRef.current && idSet.has(editingRef.current)) setEditingId(null);
      if (hoverRef.current && idSet.has(hoverRef.current)) hoverRef.current = null;
      commitItems(itemsRef.current.filter((item) => !idSet.has(item.id)));
      persistTrash(mergeTrashEntries(trashRef.current, action.entries));
      undoRef.current = {
        batch: action.entries.map((entry) => ({ index: entry.index, item: { ...entry.item } })),
        snapshot: null,
        added: null,
        restored: null,
      };
      setTrashOpen(true);
      showToast(`已重做，删除 ${ids.length} 条`, true);
      return;
    }
    if (action.kind === "insert") {
      const next = itemsRef.current.slice();
      action.entries
        .slice()
        .sort((a, b) => a.index - b.index)
        .forEach(({ index, item }) => {
          if (next.some((row) => row.id === item.id)) return;
          next.splice(Math.min(Math.max(index, 0), next.length), 0, { ...item });
        });
      commitItems(next);
      undoRef.current = { batch: null, snapshot: null, added: action.entries.map((entry) => entry.item.id), restored: null };
      setTrashOpen(false);
      const notes = reveal(action.entries.map((entry) => entry.item.id));
      const extra = notes.length ? `。${notes.join("。")}` : "";
      showToast(`已重做，加回 ${action.entries.length} 条${extra}`, true);
      return;
    }
    if (action.kind === "snapshot") {
      const before = cloneSnapshot(itemsRef.current, favRef.current, typeRef.current);
      applySnapshot(action.snapshot);
      undoRef.current = { batch: null, snapshot: before, added: null, restored: null };
      setTrashOpen(false);
      showToast("已重做", true);
      return;
    }
    restoreTrash(
      action.entries.map((entry) => entry.item.id),
      "已重做，恢复",
    );
    setTrashOpen(false);
  };

  const removeIds = (ids: string[], message: string) => {
    const entries = removalEntries(itemsRef.current, ids);
    if (!entries.length) return;
    const idSet = new Set(ids);
    if (editingRef.current && idSet.has(editingRef.current)) setEditingId(null);
    if (hoverRef.current && idSet.has(hoverRef.current)) hoverRef.current = null;
    commitItems(itemsRef.current.filter((item) => !idSet.has(item.id)));
    persistTrash(stashPlans(trashRef.current, entries, Date.now()));
    undoRef.current = { batch: entries, snapshot: null, added: null, restored: null };
    showToast(message, true);
  };

  const askDelete = (id: string) => {
    const item = itemsRef.current.find((entry) => entry.id === id);
    if (!item) return;
    const label = (item.note || "").trim() || item.name;
    setConfirm({
      title: "删除方案",
      text: `确定删除「${label}」？删除后进入回收站，保留 7 天。`,
      okLabel: "删除",
      okClass: "btn-danger",
      onOk: () => removeIds([id], `已删除「${label}」，可在回收站找回`),
    });
  };

  const restoreTrash = (ids: string[], verb = "已恢复") => {
    const picked = trashRef.current.filter((entry) => ids.includes(entry.item.id));
    if (!picked.length) return;
    const next = itemsRef.current.slice();
    picked
      .slice()
      .sort((a, b) => a.index - b.index)
      .forEach((entry) => {
        if (next.some((item) => item.id === entry.item.id)) return;
        next.splice(Math.min(Math.max(entry.index, 0), next.length), 0, { ...entry.item });
      });
    commitItems(next);
    persistTrash(dropTrash(trashRef.current, ids));
    undoRef.current = {
      batch: null,
      snapshot: null,
      added: null,
      restored: picked.map((entry) => ({ ...entry, item: { ...entry.item } })),
    };
    showToast(`${verb} ${picked.length} 条`, true);
  };

  const forgetUndo = (ids: Set<string>) => {
    const pending = undoRef.current;
    const batch = pending.batch?.filter((entry) => !ids.has(entry.item.id)) || null;
    const restored = pending.restored?.filter((entry) => !ids.has(entry.item.id)) || null;
    undoRef.current = {
      ...pending,
      batch: batch && batch.length ? batch : null,
      restored: restored && restored.length ? restored : null,
    };
  };

  const purgeTrash = (ids: string[]) => {
    if (!ids.length) return;
    forgetUndo(new Set(ids));
    persistTrash(dropTrash(trashRef.current, ids));
    showToast(`已彻底删除 ${ids.length} 条`);
  };

  const withQuiet = (update: () => void) => {
    const main = mainRef.current;
    pendingScroll.current = { x: window.scrollX, y: window.scrollY, main: main?.scrollTop || 0 };
    update();
  };

  const favVisibleKey = () => {
    if (!viewRef.current.favOnly) return "";
    return filterPlans(itemsRef.current, viewRef.current, favRef.current)
      .map((item) => item.id)
      .join("|");
  };

  const toggleItemFavorite = (id: string) => {
    const before = favVisibleKey();
    const current = itemsRef.current.find((item) => item.id === id);
    if (!current) return;
    const next = itemsRef.current.map((item) => (item.id === id ? { ...item, favorite: item.favorite !== true } : item));
    const visible = filterPlans(next, viewRef.current, favRef.current);
    const siblings = visible.filter((item) => item.type === current.type && item.name === current.name);
    const after = viewRef.current.favOnly ? visible.map((item) => item.id).join("|") : "";
    const update = () => commitItems(next);
    if ((viewRef.current.favOnly && after !== before) || siblings.length > 1) withQuiet(update);
    else update();
  };

  const toggleGun = (name: string) => {
    const before = favVisibleKey();
    const table = { ...favRef.current };
    if (table[name] === true) delete table[name];
    else table[name] = true;
    const sample = itemsRef.current.find((item) => item.name === name);
    const visible = filterPlans(itemsRef.current, viewRef.current, table);
    const after = viewRef.current.favOnly ? visible.map((item) => item.id).join("|") : "";
    const gunsInType = new Set(visible.filter((item) => sample && item.type === sample.type).map((item) => item.name));
    const update = () => persistFavs(table);
    if ((viewRef.current.favOnly && after !== before) || gunsInType.size > 1) withQuiet(update);
    else update();
  };

  const commitNote = (id: string, value: string) => {
    const note = value.trim();
    commitItems(itemsRef.current.map((item) => (item.id === id ? { ...item, note } : item)));
  };

  const commitPrice = (id: string, value: string) => {
    const current = itemsRef.current.find((item) => item.id === id);
    if (!current) return;
    const nextPrice = normalizePrice(value);
    if (nextPrice === (current.price || "")) return;
    const next = itemsRef.current.map((item) => (item.id === id ? { ...item, price: nextPrice } : item));
    const siblings = next.filter((item) => item.type === current.type && item.name === current.name);
    const update = () => commitItems(next);
    if (siblings.length > 1) withQuiet(update);
    else update();
  };

  const saveEdit = (draft: { name: string; type: string; price: string; note: string; code: string }) => {
    const name = draft.name.trim();
    const type = draft.type;
    const code = draft.code.trim();
    const price = normalizePrice(draft.price);
    const note = draft.note.trim();
    if (!name) return showToast("请填写枪名");
    if (!type || !TYPE_NAME[type] || type === "all") return showToast("请选择枪械种类");
    const current = itemsRef.current.find((item) => item.id === editingId);
    if (!current) return;
    const prevName = current.name;
    const prevType = current.type;
    const prevPrice = current.price || "";
    const renamed = itemsRef.current.map((item) => (item.id === current.id ? { ...item, name, code, price, note } : item));
    const remembered = rememberType(name, type, renamed, typeRef.current);
    persistTypes(remembered.typeOverrides);
    commitItems(remembered.items);
    setEditingId(null);
    if (prevName !== name || prevType !== type || prevPrice !== price) {
      const notes = reveal([current.id]);
      showToast(notes.length ? `已保存。${notes.join("。")}` : `已将「${name}」记为${TYPE_NAME[type]}，后续同名会沿用`);
    } else {
      showToast(`已将「${name}」记为${TYPE_NAME[type]}，后续同名会沿用`);
    }
  };

  const askRetype = (name: string) => {
    const current = overrideType(name, typeRef.current) || itemsRef.current.find((item) => item.name === name)?.type || "other";
    setConfirm({
      title: "修改分类",
      text: `「${name}」的全部分案都会改成所选分类，并记住。`,
      okLabel: "保存",
      okClass: "btn-primary",
      typeValue: current,
      onOk: (type) => {
        if (!type) return;
        const remembered = rememberType(name, type, itemsRef.current, typeRef.current);
        persistTypes(remembered.typeOverrides);
        commitItems(remembered.items);
        showToast(`已将「${name}」记为${TYPE_NAME[type] || "特殊"}，后续同名会沿用`);
      },
    });
  };

  const openCompare = (name: string, type: string) => {
    const visible = filterPlans(itemsRef.current, viewRef.current, favRef.current).filter((item) => item.name === name && item.type === type);
    if (visible.length < 2) return showToast("当前筛选下不足两套，无法对比");
    const narrowed = !!viewRef.current.query.trim() || viewRef.current.priceBand !== "all" || viewRef.current.favOnly;
    setCompare({
      title: `${name} · ${TYPE_NAME[type] || ""}`,
      note: narrowed ? "仅对比当前筛选结果" : "同一分组里的方案",
      items: visible,
    });
  };

  const planById = (id: string) =>
    itemsRef.current.find((entry) => entry.id === id) || trashRef.current.find((entry) => entry.item.id === id)?.item;

  const copyCode = async (id: string) => {
    const item = planById(id);
    if (!item?.code) return false;
    const ok = await copyText(item.code);
    if (!ok) {
      showToast("复制失败，请检查剪贴板权限");
      return false;
    }
    showToast("已复制改枪码");
    return true;
  };

  const copyCompare = async (id: string) => {
    const item = itemsRef.current.find((entry) => entry.id === id);
    if (!item?.code) return showToast("这套没有改枪码");
    const ok = await copyText(item.code);
    showToast(ok ? "已复制这套改枪码" : "复制失败，请检查剪贴板权限");
  };

  const copyHovered = (id: string) => {
    const item = planById(id);
    if (!item?.code) {
      showToast("这套没有改枪码");
      return;
    }
    void copyCode(id);
  };

  const pasteQuick = async () => {
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      showToast("无法读取剪贴板", false, true);
      return;
    }
    if (!text.trim()) {
      showToast("剪贴板是空的", false, true);
      return;
    }
    setQuick((current) => (current.trim() ? `${current.replace(/\s+$/, "")}\n${text}` : text));
    const box = document.getElementById("quickAdd");
    if (box instanceof HTMLTextAreaElement) box.focus();
  };

  const sharePlan = async (id: string) => {
    const item = itemsRef.current.find((entry) => entry.id === id);
    if (!item) return;
    const result = await shareOne(item);
    if (result === "copied") showToast("已复制分享文案");
    if (result === "failed") showToast("复制失败，请检查剪贴板权限");
  };

  useEffect(() => {
    itemsRef.current = items;
    favRef.current = gunFavs;
    typeRef.current = typeOverrides;
    viewRef.current = { category, query, favOnly, priceBand };
    staleRef.current = stale;
    unsavedRef.current = unsaved;
    menuRef.current = menuOpen;
    confirmRef.current = confirm;
    compareRef.current = compare;
    editingRef.current = editingId;
    trashRef.current = trash;
    trashOpenRef.current = trashOpen;
    undoActionRef.current = undo;
    redoActionRef.current = redo;
    exportActionRef.current = exportBackup;
    pasteActionRef.current = () => {
      void pasteQuick();
    };
    copyActionRef.current = copyHovered;
    toastActionRef.current = showToast;
    askDeleteRef.current = askDelete;
  });

  useEffect(() => {
    if (!toast || toast.undo) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useLayoutEffect(() => {
    const snap = pendingScroll.current;
    if (!snap) return;
    pendingScroll.current = null;
    window.scrollTo(snap.x, snap.y);
    if (mainRef.current) mainRef.current.scrollTop = snap.main;
  });

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (!event.key || ![STORAGE_KEY, GUN_FAV_KEY, TYPE_OVERRIDE_KEY, TRASH_KEY].includes(event.key)) return;
      staleRef.current = true;
      setStale(true);
      toastActionRef.current("其他标签页已改过数据，请先刷新");
    };
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!unsavedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".more")) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (compareRef.current) {
          event.preventDefault();
          setCompare(null);
          return;
        }
        if (menuRef.current) {
          event.preventDefault();
          setMenuOpen(false);
          return;
        }
        if (editingRef.current) {
          event.preventDefault();
          setEditingId(null);
          return;
        }
        if (confirmRef.current) {
          event.preventDefault();
          setConfirm(null);
          return;
        }
        if (trashOpenRef.current) {
          event.preventDefault();
          setTrashOpen(false);
          return;
        }
        const target = event.target;
        if (target instanceof HTMLElement && target.id === "quickAdd") return;
        if (target instanceof HTMLElement && target.id === "q") {
          event.preventDefault();
          setQueryInput("");
          window.clearTimeout(searchTimer.current);
          setQuery("");
        }
        return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target;
        if (target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
        if (compareRef.current || confirmRef.current || editingRef.current || trashOpenRef.current || menuRef.current) return;
        const id = hoverRef.current;
        if (!id) return;
        event.preventDefault();
        askDeleteRef.current(id);
        return;
      }
      if (!event.altKey && (event.metaKey || event.ctrlKey) && !event.repeat && !event.isComposing && event.key !== "Process") {
        const key = event.key.toLowerCase();
        const target = event.target;
        const typing = target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);
        if (key === "f" && !event.shiftKey) {
          const box = document.getElementById("q");
          if (box instanceof HTMLInputElement) {
            event.preventDefault();
            box.focus();
            box.select();
          }
          return;
        }
        if (key === "s" && !event.shiftKey) {
          event.preventDefault();
          exportActionRef.current();
          return;
        }
        if (key === "c" && !event.shiftKey && !typing) {
          const selectedText = window.getSelection();
          const chosen = selectedText && !selectedText.isCollapsed ? selectedText.toString() : "";
          if (!chosen) {
            const id = hoverRef.current;
            if (id) {
              event.preventDefault();
              copyActionRef.current(id);
            }
          }
          return;
        }
        if (key === "v" && !event.shiftKey && !typing) {
          event.preventDefault();
          pasteActionRef.current();
          return;
        }
        if ((key === "y" && !event.shiftKey) || (key === "z" && event.shiftKey)) {
          if (target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
            const field = target as HTMLInputElement;
            if (!field.readOnly && !field.disabled) return;
          }
          if (!redoRef.current) return;
          event.preventDefault();
          redoActionRef.current();
          return;
        }
      }
      if (event.key.toLowerCase() !== "z" || event.altKey || event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
      const target = event.target;
      if (target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
        const field = target as HTMLInputElement;
        if (!field.readOnly && !field.disabled) return;
      }
      const pending = undoRef.current;
      if ((!pending.batch || !pending.batch.length) && !pending.snapshot && !(pending.added && pending.added.length) && !(pending.restored && pending.restored.length)) return;
      event.preventDefault();
      undoActionRef.current();
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !/INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      window.clearTimeout(focusTimer.current);
      focusTimer.current = window.setTimeout(() => {
        if (suppressScroll.current) return;
        syncViewport();
        target.scrollIntoView({ block: "center", inline: "nearest" });
      }, 300);
    };
    const onResize = () => syncViewport();
    const onOrient = () => window.setTimeout(syncViewport, 250);
    syncViewport();
    window.addEventListener("storage", onStorage);
    window.addEventListener("beforeunload", onLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onOrient);
    window.visualViewport?.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("scroll", syncViewport);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    if (location.protocol === "http:" || location.protocol === "https:") {
      fetch("/api/build", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { build?: string }) => {
          if (data?.build && data.build !== APP_BUILD) setUpdateReady(true);
        })
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("beforeunload", onLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrient);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("scroll", syncViewport);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!highlight.length) return;
    const main = mainRef.current;
    const cards = highlight
      .map((id) => document.querySelector(`article.card[data-id="${CSS.escape(id)}"]`))
      .filter((node): node is HTMLElement => node instanceof HTMLElement);
    if (main && cards.length) {
      cards.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const target = cards[0];
      const cardRect = target.getBoundingClientRect();
      const mainRect = main.getBoundingClientRect();
      const mainScrolls = /(auto|scroll)/.test(getComputedStyle(main).overflowY);
      const scroller = mainScrolls ? main : document.scrollingElement || document.documentElement;
      const delta = cardRect.top - mainRect.top - (mainRect.height - cardRect.height) / 2;
      scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + delta), behavior: "smooth" });
    }
    const timer = window.setTimeout(() => setHighlight([]), 1800);
    return () => window.clearTimeout(timer);
  }, [highlight]);

  const view: ViewState = { category, query, favOnly, priceBand };
  const visible = useMemo(
    () => filterPlans(items, { category, query, favOnly, priceBand }, gunFavs),
    [items, category, query, favOnly, priceBand, gunFavs]
  );
  const groups = useMemo(() => groupPlans(visible, gunFavs), [visible, gunFavs]);
  const counts = useMemo(() => categoryCounts(items), [items]);
  const filtering = isFiltering(view);
  const backupDue = backupClock >= 0 && backupIsDue(localStorage, items.length);
  const editing = items.find((item) => item.id === editingId) || null;
  const gunCount = new Set(items.map((item) => item.name)).size;

  return (
    <div className="app">
      <HeaderBar
        planCount={items.length}
        gunCount={gunCount}
        query={queryInput}
        onQuery={(value) => {
          setQueryInput(value);
          window.clearTimeout(searchTimer.current);
          searchTimer.current = window.setTimeout(() => setQuery(value), 180);
        }}
        onImport={() => {
          setMenuOpen(false);
          importMode.current = "merge";
          fileRef.current?.click();
        }}
        onExport={exportBackup}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onCopyAll={async () => {
          setMenuOpen(false);
          const ok = await copyText(JSON.stringify(backupPayload(itemsRef.current, favRef.current, typeRef.current), null, 2));
          if (!ok) {
            exportBackup();
            showToast("复制失败，已改为下载备份");
            return;
          }
          markBackedUp(localStorage);
          setBackupClock((value) => value + 1);
          showToast("已复制全部数据");
        }}
        onRestore={() => {
          setMenuOpen(false);
          importMode.current = "restore";
          fileRef.current?.click();
        }}
        onShareView={() => {
          setMenuOpen(false);
          void shareEncoded(filterPlans(itemsRef.current, viewRef.current, favRef.current), "已复制当前结果的分享码");
        }}
        onRetype={() => {
          setMenuOpen(false);
          setConfirm({
            title: "重新自动分类",
            text: "只更新还没有手动指定分类的方案。已经记住的枪名会跳过。",
            okLabel: "开始归类",
            okClass: "btn-danger",
            onOk: () => {
              const result = retypeUnlocked(itemsRef.current, typeRef.current);
              if (result.changed) commitItems(result.items);
              showToast(result.changed ? `已更新 ${result.changed} 条分类` : "没有需要更新的分类");
            },
          });
        }}
        onClear={() => {
          setMenuOpen(false);
          if (!itemsRef.current.length) return;
          setConfirm({
            title: "清空全部",
            text: "确定清空全部改枪码？此操作只影响本机保存的数据。",
            okLabel: "清空",
            okClass: "btn-danger",
            onOk: () => {
              const entries = itemsRef.current.map((item, index) => ({ index, item: { ...item } }));
              commitItems([]);
              persistTrash(stashPlans(trashRef.current, entries, Date.now()));
              undoRef.current = { batch: entries, snapshot: null, added: null, restored: null };
              showToast("已清空全部方案", true);
            },
          });
        }}
        backupDue={backupDue}
        unsaved={unsaved}
        stale={stale}
        updateReady={updateReady}
        summary={summary}
        onBackupNow={exportBackup}
        onSnooze={() => {
          if (!snoozeBackup(localStorage)) showToast("无法记下关闭时间，下次打开仍会提醒");
          setBackupClock((value) => value + 1);
        }}
        onUnsavedExport={exportBackup}
        onReload={() => location.reload()}
        onUpdate={() => {
          const url = new URL(location.href);
          url.searchParams.set("_v", String(Date.now()));
          location.replace(url.toString());
        }}
        onDismissSummary={() => setSummary("")}
        quick={<QuickAdd value={quick} onChange={setQuick} onSubmit={ingestFromBox} />}
        file={
          <input
            id="importFile"
            ref={fileRef}
            type="file"
            accept="application/json,.json,text/plain,.txt"
            hidden
            onChange={(event) => {
              const input = event.target;
              const file = input.files && input.files[0];
              const mode = importMode.current;
              importMode.current = "merge";
              input.value = "";
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                try {
                  importRows(String(reader.result || ""), mode);
                } catch {
                  showToast("导入失败：文件无法读取");
                }
              };
              reader.onerror = () => showToast("导入失败：文件无法读取");
              reader.readAsText(file);
            }}
          />
        }
      />
      <div className="layout">
        <CategoryAside
          active={category}
          counts={counts}
          onPick={(id) => {
            setTrashOpen(false);
            setCategory((current) => (current === id && id !== "all" ? "all" : id));
          }}
        />
        <main ref={mainRef}>
          <FilterToolbar
            favOnly={favOnly}
            priceBand={priceBand}
            filtering={filtering}
            status={trashOpen ? "删除的方案保留 7 天。彻底删除和清空后不能恢复。" : statusText(items, visible, view)}
            onView={(fav) => {
              setTrashOpen(false);
              setFavOnly(fav);
            }}
            onPrice={(band) => {
              setTrashOpen(false);
              setPriceBand(band);
            }}
            onClear={() => {
              setTrashOpen(false);
              setCategory("all");
              setQuery("");
              setQueryInput("");
              setFavOnly(false);
              setPriceBand("all");
              window.clearTimeout(searchTimer.current);
            }}
            trashCount={trash.length}
            trashOpen={trashOpen}
            onOpenTrash={() => {
              hoverRef.current = null;
              if (trashOpen) {
                setTrashOpen(false);
                return;
              }
              const fresh = freshTrash(trashRef.current, Date.now());
              if (fresh.length !== trashRef.current.length) persistTrash(fresh);
              setTrashOpen(true);
            }}
          />
          {trashOpen ? (
            <TrashBoard
              entries={trash}
              onRestore={restoreTrash}
              onPurge={(ids) => {
                setConfirm({
                  title: "彻底删除",
                  text: `这 ${ids.length} 条会从回收站移除，不能再恢复。`,
                  okLabel: "彻底删除",
                  okClass: "btn-danger",
                  onOk: () => purgeTrash(ids),
                });
              }}
              onClear={() => {
                setConfirm({
                  title: "清空回收站",
                  text: "回收站里的方案会全部移除，不能再恢复。",
                  okLabel: "一键清空",
                  okClass: "btn-danger",
                  onOk: () => purgeTrash(trashRef.current.map((entry) => entry.item.id)),
                });
              }}
              onHover={(id) => {
                hoverRef.current = id;
              }}
            />
          ) : (
            <GunBoard
              groups={groups}
              gunFavs={gunFavs}
              highlight={highlight}
              empty={visible.length ? null : emptyCopy(items, view, gunFavs)}
              onToggleGun={toggleGun}
              onCompare={openCompare}
              onRetype={askRetype}
              onToggleFav={toggleItemFavorite}
              onShare={(id) => void sharePlan(id)}
              onEdit={setEditingId}
              onDelete={(id) => {
                const item = itemsRef.current.find((entry) => entry.id === id);
                if (!item) return;
                removeIds([id], `已删除「${(item.note || "").trim() || item.name}」`);
              }}
              onCopy={copyCode}
              onCommitNote={commitNote}
              onCommitPrice={commitPrice}
              onHover={(id) => {
                hoverRef.current = id;
              }}
            />
          )}
        </main>
      </div>
      <EditModal
        key={editingId ? `edit-${editingId}` : "edit-closed"}
        item={editing}
        typeOverrides={typeOverrides}
        onClose={() => setEditingId(null)}
        onSave={saveEdit}
        onDelete={() => {
          if (editingId) {
            const item = itemsRef.current.find((entry) => entry.id === editingId);
            if (item) removeIds([editingId], `已删除「${(item.note || "").trim() || item.name}」`);
          }
        }}
      />
      <ConfirmModal
        key={`${confirm?.title || ""}:${confirm?.typeValue || ""}:${confirm?.okLabel || ""}`}
        open={!!confirm}
        title={confirm?.title || ""}
        text={confirm?.text || ""}
        okLabel={confirm?.okLabel || "确定"}
        okClass={confirm?.okClass || "btn-danger"}
        altLabel={confirm?.altLabel}
        typeValue={confirm?.typeValue}
        onCancel={() => setConfirm(null)}
        onAlt={() => {
          const action = confirm?.onAlt;
          setConfirm(null);
          action?.();
        }}
        onOk={(type) => {
          const action = confirm?.onOk;
          setConfirm(null);
          action?.(type);
        }}
      />
      <CompareModal
        key={compare ? `compare-${compare.items.map((item) => item.id).join("|")}` : "compare-closed"}
        open={!!compare}
        title={compare?.title || "对比"}
        note={compare?.note || ""}
        items={compare?.items ?? EMPTY_PLANS}
        onClose={() => setCompare(null)}
        onCopy={(id) => void copyCompare(id)}
        onInvalid={() => showToast("请勾选 2 到 4 套")}
      />
      <ToastBar text={toast?.text || ""} undo={!!toast?.undo} onUndo={undo} />
    </div>
  );
}
