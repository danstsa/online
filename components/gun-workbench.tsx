"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { TYPE_NAME } from "@/lib/catalog";
import {
  backupPayload,
  classifyPaste,
  formatSummary,
  isBackup,
  mergeGunFavorites,
  mergeTypeOverrides,
  rowsFrom,
} from "@/lib/backup";
import { copyText, downloadJson, shareOne } from "@/lib/browser";
import { categoryCounts, emptyCopy, ensureVisible, filterPlans, groupPlans, isFiltering, statusText } from "@/lib/filters";
import { addRows, mergeMessage, overrideType, rememberType, retypeUnlocked } from "@/lib/plans";
import { parseBulk } from "@/lib/parse";
import { normalizePrice } from "@/lib/prices";
import { cloneSnapshot, restoreFromBackup } from "@/lib/restore";
import { decodeShare, encodeShare, partialShareFile, shareTooLong } from "@/lib/share";
import { backupIsDue, markBackedUp, snoozeBackup } from "@/lib/storage";
import { freshTrash } from "@/lib/trash";
import type { BackupFile, Plan, PriceBand, ViewState } from "@/lib/types";
import { useWorkbenchEvents } from "@/hooks/use-workbench-events";
import { useWorkbenchStore, type WorkbenchBridge } from "@/hooks/use-workbench-store";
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
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

type ConfirmState = {
  title: string;
  text: string;
  okLabel: string;
  okClass: string;
  altLabel?: string;
  typeValue?: string;
  requirePassword?: boolean;
  onOk: (type?: string, password?: string) => unknown;
  onAlt?: () => unknown;
};

type CompareState = {
  title: string;
  note: string;
  items: Plan[];
};

export function GunWorkbench() {
  const bridgeRef = useRef<WorkbenchBridge | null>(null);
  const {
    items,
    gunFavs,
    typeOverrides,
    trash,
    unsaved,
    cloudStatus,
    toast,
    setToast,
    backupClock,
    setBackupClock,
    itemsRef,
    favRef,
    typeRef,
    trashRef,
    undoRef,
    redoRef,
    staleRef,
    unsavedRef,
    showToast,
    commitItems,
    persistFavs,
    persistTypes,
    persistTrash,
    undo,
    redo,
    removeIds,
    clearAllItems,
    restoreTrash,
    purgeTrash,
  } = useWorkbenchStore(bridgeRef);

  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [hipfireOnly, setHipfireOnly] = useState(false);
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [trashOpen, setTrashOpen] = useState(false);
  const [stale, setStale] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [summary, setSummary] = useState("");
  const [quick, setQuick] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [compare, setCompare] = useState<CompareState | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [collapsedGuns, setCollapsedGuns] = useState<Record<string, boolean>>({});
  const [showTop, setShowTop] = useState(false);

  const viewRef = useRef<ViewState>({ category, query, favOnly, hipfireOnly, priceBand });
  const hoverRef = useRef<string | null>(null);
  const trashOpenRef = useRef(false);
  const askDeleteRef = useRef<(id: string) => void>(() => {});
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
  const storeRef = useRef({
    items,
    gunFavs,
    typeOverrides,
    trash,
    commitItems,
    persistFavs,
    persistTypes,
    showToast,
    removeIds,
  });
  const undoActionRef = useRef<() => void>(() => {});
  const redoActionRef = useRef<() => void>(() => {});
  const exportActionRef = useRef<() => void>(() => {});
  const pasteActionRef = useRef<() => void>(() => {});
  const copyActionRef = useRef<(id: string) => void>(() => {});
  const toastActionRef = useRef<(text: string, undo?: boolean) => void>(() => {});

  const reveal = (ids: string[]) => {
    window.clearTimeout(searchTimer.current);
    const targets = ids.map((id) => itemsRef.current.find((item) => item.id === id)).filter((item): item is Plan => !!item);
    if (!targets.length) return [];
    setTrashOpen(false);
    setCollapsedGuns((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of targets) {
        if (next[item.name]) {
          delete next[item.name];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    const result = ensureVisible(targets, viewRef.current, favRef.current);
    setCategory(result.view.category);
    setQuery(result.view.query);
    setQueryInput(result.view.query);
    setFavOnly(result.view.favOnly);
    setHipfireOnly(result.view.hipfireOnly === true);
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
    if (result.changed && !commitItems(result.items)) return null;
    finishMerge(result, verb, summarize);
    return result;
  };

  const mergePayload = (data: unknown, done?: () => void) => {
    const rows = rowsFrom(data);
    if (!rows) {
      showToast("导入失败：不是方案数组");
      return false;
    }
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const prevFavs = favRef.current;
    const prevTypes = typeRef.current;
    const backupInput = isBackup(data);
    let favs = prevFavs;
    let types = prevTypes;
    if (backupInput) {
      favs = mergeGunFavorites(favs, data.gunFavorites);
      types = mergeTypeOverrides(types, data.typeOverrides);
      if (!persistFavs(favs)) return false;
      if (!persistTypes(types)) {
        persistFavs(prevFavs, true);
        return false;
      }
    }
    if (!rows.length) {
      const line = formatSummary(itemsRef.current, favs);
      setSummary(line);
      showToast(`没有可导入的方案。${line}`);
      done?.();
      return true;
    }
    const result = addRows(itemsRef.current, rows, types);
    if (result.changed && !commitItems(result.items)) {
      if (backupInput) {
        persistFavs(prevFavs, true);
        persistTypes(prevTypes, true);
      }
      return false;
    }
    finishMerge(result, "已导入", true);
    done?.();
    return true;
  };

  const restoreBackup = (data: BackupFile) => {
    if (!isBackup(data)) {
      showToast("导入失败：不是完整备份，没有覆盖本地数据");
      return;
    }
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return;
    }
    const snapshot = cloneSnapshot(itemsRef.current, favRef.current, typeRef.current);
    const restored = restoreFromBackup(data, typeRef.current);
    if (!commitItems(restored.items)) return;
    const favOk = persistFavs(restored.gunFavorites, true);
    const typeOk = persistTypes(restored.typeOverrides, true);
    try {
      markBackedUp(localStorage);
    } catch {
      /* 与旧页一样，记不住备份时间也不中断恢复 */
    }
    setBackupClock((value) => value + 1);
    undoRef.current = { batch: null, snapshot, added: null, restored: null };
    const line = formatSummary(restored.items, restored.gunFavorites);
    setSummary(line);
    if (!favOk || !typeOk) {
      showToast(`主列表已恢复 ${restored.items.length} 套，但收藏或分类记忆未写入本机，请立即导出。${line}`, true);
      return;
    }
    showToast(`已恢复 ${restored.items.length} 套方案。${line}`, true);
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
    return !!result && (result.added > 0 || result.skipped > 0);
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
  const withQuiet = useCallback((update: () => void) => {
    const main = mainRef.current;
    pendingScroll.current = { x: window.scrollX, y: window.scrollY, main: main?.scrollTop || 0 };
    update();
  }, []);

  const favVisibleKey = useCallback(() => {
    if (!viewRef.current.favOnly) return "";
    const { items: currentItems, gunFavs: currentFavs } = storeRef.current;
    return filterPlans(currentItems, viewRef.current, currentFavs)
      .map((item) => item.id)
      .join("|");
  }, []);

  const toggleCollapseGun = useCallback((name: string) => {
    setCollapsedGuns((prev) => {
      if (prev[name]) {
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return { ...prev, [name]: true };
    });
  }, []);

  const toggleItemFavorite = useCallback((id: string) => {
    const { items: currentItems, gunFavs: currentFavs, commitItems: commit } = storeRef.current;
    const before = favVisibleKey();
    const current = currentItems.find((item) => item.id === id);
    if (!current) return;
    const next = currentItems.map((item) => (item.id === id ? { ...item, favorite: item.favorite !== true } : item));
    const visible = filterPlans(next, viewRef.current, currentFavs);
    const siblings = visible.filter((item) => item.type === current.type && item.name === current.name);
    const after = viewRef.current.favOnly ? visible.map((item) => item.id).join("|") : "";
    const update = () => commit(next);
    if ((viewRef.current.favOnly && after !== before) || siblings.length > 1) withQuiet(update);
    else update();
  }, [favVisibleKey, withQuiet]);

  const toggleGun = useCallback((name: string) => {
    const { items: currentItems, gunFavs: currentFavs, persistFavs: saveFavs } = storeRef.current;
    const before = favVisibleKey();
    const table = { ...currentFavs };
    if (table[name] === true) delete table[name];
    else table[name] = true;
    const sample = currentItems.find((item) => item.name === name);
    const visible = filterPlans(currentItems, viewRef.current, table);
    const after = viewRef.current.favOnly ? visible.map((item) => item.id).join("|") : "";
    const gunsInType = new Set(visible.filter((item) => sample && item.type === sample.type).map((item) => item.name));
    const update = () => saveFavs(table);
    if ((viewRef.current.favOnly && after !== before) || gunsInType.size > 1) withQuiet(update);
    else update();
  }, [favVisibleKey, withQuiet]);

  const commitNote = useCallback((id: string, value: string) => {
    const { items: currentItems, commitItems: commit } = storeRef.current;
    const current = currentItems.find((item) => item.id === id);
    if (!current) return;
    const note = value.trim();
    if ((current.note || "") === note) return;
    commit(currentItems.map((item) => (item.id === id ? { ...item, note } : item)));
  }, []);

  const commitPrice = useCallback((id: string, value: string) => {
    const { items: currentItems, commitItems: commit } = storeRef.current;
    const current = currentItems.find((item) => item.id === id);
    if (!current) return;
    const nextPrice = normalizePrice(value);
    if (nextPrice === (current.price || "")) return;
    const next = currentItems.map((item) => (item.id === id ? { ...item, price: nextPrice } : item));
    const siblings = next.filter((item) => item.type === current.type && item.name === current.name);
    const update = () => commit(next);
    if (siblings.length > 1) withQuiet(update);
    else update();
  }, [withQuiet]);

  const saveEdit = (draft: { name: string; type: string; price: string; note: string; code: string; hipfire: boolean }) => {
    const name = draft.name.trim();
    const type = draft.type;
    const code = draft.code.trim();
    const price = normalizePrice(draft.price);
    const note = draft.note.trim();
    const hipfire = draft.hipfire;
    if (!name) return showToast("请填写枪名");
    if (!type || !TYPE_NAME[type] || type === "all") return showToast("请选择枪械种类");
    const current = itemsRef.current.find((item) => item.id === editingId);
    if (!current) return;
    const prevName = current.name;
    const prevType = current.type;
    const prevPrice = current.price || "";
    const prevHipfire = current.hipfire === true;
    const renamed = itemsRef.current.map((item) => (item.id === current.id ? { ...item, name, code, price, note, hipfire } : item));
    const remembered = rememberType(name, type, renamed, typeRef.current);
    if (!commitItems(remembered.items)) return;
    const typeOk = persistTypes(remembered.typeOverrides);
    setEditingId(null);
    if (!typeOk) return;
    if (prevName !== name || prevType !== type || prevPrice !== price || prevHipfire !== hipfire) {
      const notes = reveal([current.id]);
      showToast(notes.length ? `已保存。${notes.join("。")}` : `已将「${name}」记为${TYPE_NAME[type]}，后续同名会沿用`);
    } else {
      showToast(`已将「${name}」记为${TYPE_NAME[type]}，后续同名会沿用`);
    }
  };

  const askRetype = useCallback((name: string) => {
    const { items: currentItems, typeOverrides: currentTypes, commitItems: commit, persistTypes: saveTypes, showToast: toastMsg } = storeRef.current;
    const current = overrideType(name, currentTypes) || currentItems.find((item) => item.name === name)?.type || "other";
    setConfirm({
      title: "修改分类",
      text: `「${name}」的全部分案都会改成所选分类，并记住。`,
      okLabel: "保存",
      okClass: "btn-primary",
      typeValue: current,
      onOk: (type) => {
        if (!type) return;
        const { items: latestItems, typeOverrides: latestTypes } = storeRef.current;
        const remembered = rememberType(name, type, latestItems, latestTypes);
        if (!commit(remembered.items)) return;
        if (!saveTypes(remembered.typeOverrides)) return;
        toastMsg(`已将「${name}」记为${TYPE_NAME[type] || "特殊"}，后续同名会沿用`);
      },
    });
  }, []);

  const openCompare = useCallback((name: string, type: string) => {
    const { items: currentItems, gunFavs: currentFavs, showToast: toastMsg } = storeRef.current;
    const visible = filterPlans(currentItems, viewRef.current, currentFavs).filter((item) => item.name === name && item.type === type);
    if (visible.length < 2) return toastMsg("当前筛选下不足两套，无法对比");
    const narrowed = !!viewRef.current.query.trim() || viewRef.current.priceBand !== "all" || viewRef.current.favOnly;
    setCompare({
      title: `${name} · ${TYPE_NAME[type] || ""}`,
      note: narrowed ? "仅对比当前筛选结果" : "同一分组里的方案",
      items: visible,
    });
  }, []);

  const planById = useCallback((id: string) => {
    const { items: currentItems, trash: currentTrash } = storeRef.current;
    return currentItems.find((entry) => entry.id === id) || currentTrash.find((entry) => entry.item.id === id)?.item;
  }, []);

  const copyCode = useCallback(async (id: string) => {
    const item = planById(id);
    if (!item?.code) return false;
    const ok = await copyText(item.code);
    if (!ok) {
      storeRef.current.showToast("复制失败，请检查剪贴板权限");
      return false;
    }
    storeRef.current.showToast("已复制改枪码");
    return true;
  }, [planById]);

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

  const sharePlan = useCallback(async (id: string) => {
    const item = storeRef.current.items.find((entry) => entry.id === id);
    if (!item) return;
    const result = await shareOne(item);
    if (result === "copied") storeRef.current.showToast("已复制分享文案");
    if (result === "failed") storeRef.current.showToast("复制失败，请检查剪贴板权限");
  }, []);

  const handleSharePlan = useCallback((id: string) => {
    void sharePlan(id);
  }, [sharePlan]);

  const handleDeletePlan = useCallback((id: string) => {
    const { items: currentItems, removeIds: remove } = storeRef.current;
    const item = currentItems.find((entry) => entry.id === id);
    if (!item) return;
    remove([id], `已删除「${(item.note || "").trim() || item.name}」`);
  }, []);

  const handleHoverPlan = useCallback((id: string | null) => {
    hoverRef.current = id;
  }, []);

  // Sync latest handlers into refs. This effect only writes refs, so it does not schedule another render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    itemsRef.current = items;
    favRef.current = gunFavs;
    typeRef.current = typeOverrides;
    storeRef.current = {
      items,
      gunFavs,
      typeOverrides,
      trash,
      commitItems,
      persistFavs,
      persistTypes,
      showToast,
      removeIds,
    };
    viewRef.current = { category, query, favOnly, hipfireOnly, priceBand };
    if (stale) staleRef.current = true;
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
    bridgeRef.current = {
      reveal,
      setEditingId,
      setTrashOpen,
      getEditingId: () => editingRef.current,
      getHoverId: () => hoverRef.current,
      setHoverId: (id) => {
        hoverRef.current = id;
      },
    };
  });

  useEffect(() => {
    if (!toast || toast.undo) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast, setToast]);

  useLayoutEffect(() => {
    const snap = pendingScroll.current;
    if (!snap) return;
    pendingScroll.current = null;
    window.scrollTo(snap.x, snap.y);
    if (mainRef.current) mainRef.current.scrollTop = snap.main;
  });

  useEffect(() => {
    const main = mainRef.current;
    const onScroll = () => {
      const y = Math.max(window.scrollY || 0, main?.scrollTop || 0);
      setShowTop(y > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    main?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      main?.removeEventListener("scroll", onScroll);
    };
  }, []);


  useWorkbenchEvents({
    searchTimer,
    focusTimer,
    suppressScroll,
    hoverRef,
    undoRef,
    redoRef,
    staleRef,
    unsavedRef,
    menuRef,
    confirmRef,
    compareRef,
    editingRef,
    trashOpenRef,
    undoActionRef,
    redoActionRef,
    exportActionRef,
    pasteActionRef,
    copyActionRef,
    toastActionRef,
    askDeleteRef,
    setStale,
    setMenuOpen,
    setCompare,
    setEditingId,
    setConfirm,
    setTrashOpen,
    setQueryInput,
    setQuery,
    setUpdateReady,
  });

  useEffect(() => {
    if (!highlight.length) return;
    let timer = 0;
    const raf = window.requestAnimationFrame(() => {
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
        const containerTop = mainScrolls ? mainRect.top : 0;
        const containerHeight = mainScrolls ? mainRect.height : window.innerHeight;
        const delta = cardRect.top - containerTop - (containerHeight - cardRect.height) / 2;
        scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + delta), behavior: "smooth" });
      }
      timer = window.setTimeout(() => setHighlight([]), 1800);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer) window.clearTimeout(timer);
    };
  }, [highlight]);

  const view: ViewState = { category, query, favOnly, hipfireOnly, priceBand };
  const visible = useMemo(
    () => filterPlans(items, { category, query, favOnly, hipfireOnly, priceBand }, gunFavs),
    [items, category, query, favOnly, hipfireOnly, priceBand, gunFavs]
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
        cloudStatus={cloudStatus}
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
              if (result.changed && !commitItems(result.items)) return;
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
              clearAllItems();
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
              if (file.size > MAX_IMPORT_BYTES) {
                showToast("导入失败：文件超过 10MB");
                return;
              }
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
            hipfireOnly={hipfireOnly}
            priceBand={priceBand}
            filtering={filtering}
            status={trashOpen ? "删除的方案保留 7 天。彻底删除和清空后不能恢复。" : statusText(items, visible, view)}
            onView={(fav) => {
              setTrashOpen(false);
              setFavOnly(fav);
            }}
            onToggleHipfire={() => {
              setTrashOpen(false);
              setHipfireOnly((current) => !current);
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
              setHipfireOnly(false);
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
              onRestore={(ids) => {
                const res = restoreTrash(ids);
                if (!res.ok && res.conflicts?.length) {
                  setConfirm({
                    title: "恢复冲突",
                    text: `主库中已存在 ${res.conflicts.length} 条同 ID 方案，请选择恢复方式（保留两份会生成新 ID）。`,
                    okLabel: "覆盖主库",
                    okClass: "btn-danger",
                    altLabel: "保留两份",
                    onAlt: () => restoreTrash(ids, "已恢复", "duplicate"),
                    onOk: () => restoreTrash(ids, "已覆盖恢复", "overwrite"),
                  });
                }
              }}
              onPurge={(ids) => {
                setConfirmError(null);
                setConfirm({
                  title: "彻底删除",
                  text: `这 ${ids.length} 条会从回收站和云端移除，不能再恢复。`,
                  okLabel: "彻底删除",
                  okClass: "btn-danger",
                  requirePassword: true,
                  onOk: async (_type, password) => {
                    setConfirmBusy(true);
                    setConfirmError(null);
                    const res = await purgeTrash(ids, password || "");
                    setConfirmBusy(false);
                    if (!res.ok) {
                      setConfirmError(res.error || "密码错误");
                      return;
                    }
                    setConfirm(null);
                  },
                });
              }}
              onClear={() => {
                setConfirmError(null);
                setConfirm({
                  title: "清空回收站",
                  text: "回收站里的方案会从本地和云端全部移除，不能再恢复。",
                  okLabel: "一键清空",
                  okClass: "btn-danger",
                  requirePassword: true,
                  onOk: async (_type, password) => {
                    setConfirmBusy(true);
                    setConfirmError(null);
                    const res = await purgeTrash(
                      trashRef.current.map((entry) => entry.item.id),
                      password || "",
                    );
                    setConfirmBusy(false);
                    if (!res.ok) {
                      setConfirmError(res.error || "密码错误");
                      return;
                    }
                    setConfirm(null);
                  },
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
              collapsedGuns={collapsedGuns}
              highlight={highlight}
              empty={visible.length ? null : emptyCopy(items, view, gunFavs)}
              onToggleGun={toggleGun}
              onToggleCollapse={toggleCollapseGun}
              onCompare={openCompare}
              onRetype={askRetype}
              onToggleFav={toggleItemFavorite}
              onShare={handleSharePlan}
              onEdit={setEditingId}
              onDelete={handleDeletePlan}
              onCopy={copyCode}
              onCommitNote={commitNote}
              onCommitPrice={commitPrice}
              onHover={handleHoverPlan}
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
        requirePassword={confirm?.requirePassword}
        passwordError={confirmError}
        busy={confirmBusy}
        onCancel={() => {
          if (confirmBusy) return;
          setConfirmError(null);
          setConfirm(null);
        }}
        onAlt={() => {
          const action = confirm?.onAlt;
          setConfirmError(null);
          setConfirm(null);
          action?.();
        }}
        onOk={(type, password) => {
          const action = confirm?.onOk;
          if (confirm?.requirePassword) {
            void action?.(type, password);
            return;
          }
          setConfirmError(null);
          setConfirm(null);
          void action?.(type, password);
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
      {showTop ? (
        <button
          type="button"
          className="gun-top"
          aria-label="回到顶部"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          ↑ 顶部
        </button>
      ) : null}
    </div>
  );
}
