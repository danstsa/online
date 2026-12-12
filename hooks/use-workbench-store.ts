"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { GUN_FAV_KEY, TYPE_OVERRIDE_KEY, uid } from "@/lib/catalog";
import {
  fetchCloudSnapshot,
  purgeCloudTrash,
  pushCloudSnapshot,
  readCloudSyncAt,
  writeCloudSyncAt,
  type CloudStatus,
} from "@/lib/cloud-sync";
import { removalEntries } from "@/lib/restore";
import { bootFromStorage, writeJson, writePlans } from "@/lib/storage";
import { dropTrash, freshTrash, readTrash, stashPlans, writeTrash } from "@/lib/trash";
import type { GunFavorites, Plan, Snapshot, TrashEntry, TypeOverrides } from "@/lib/types";

export type UndoState = {
  batch: { index: number; item: Plan }[] | null;
  snapshot: Snapshot | null;
  added: string[] | null;
  restored: TrashEntry[] | null;
};

export const emptyUndo = (): UndoState => ({ batch: null, snapshot: null, added: null, restored: null });

export type RedoState =
  | { kind: "stash"; entries: TrashEntry[] }
  | { kind: "insert"; entries: { index: number; item: Plan }[] }
  | { kind: "snapshot"; snapshot: Snapshot }
  | { kind: "restore"; entries: TrashEntry[]; mode: "overwrite" | "duplicate" };

export type WorkbenchBridge = {
  reveal: (ids: string[]) => string[];
  setEditingId: (id: string | null) => void;
  setTrashOpen: (open: boolean) => void;
  getEditingId: () => string | null;
  getHoverId: () => string | null;
  setHoverId: (id: string | null) => void;
};

function readBoot() {
  if (typeof window === "undefined") {
    return { items: [] as Plan[], gunFavorites: {} as GunFavorites, typeOverrides: {} as TypeOverrides, unsaved: false, toast: null as string | null };
  }
  return bootFromStorage(localStorage);
}

function mergeTrashEntries(current: TrashEntry[], incoming: TrashEntry[]) {
  const map = new Map(incoming.map((entry) => [entry.item.id, { ...entry, item: { ...entry.item } }]));
  return [...map.values(), ...current.filter((entry) => !map.has(entry.item.id))];
}

function bridgeOf(bridge: RefObject<WorkbenchBridge | null>): WorkbenchBridge {
  return (
    bridge.current ?? {
      reveal: () => [],
      setEditingId: () => {},
      setTrashOpen: () => {},
      getEditingId: () => null,
      getHoverId: () => null,
      setHoverId: () => {},
    }
  );
}

export function useWorkbenchStore(bridge: RefObject<WorkbenchBridge | null>) {
  const boot = useState(readBoot)[0];
  const [items, setItems] = useState<Plan[]>(boot.items);
  const [gunFavs, setGunFavs] = useState<GunFavorites>(boot.gunFavorites);
  const [typeOverrides, setTypeOverrides] = useState<TypeOverrides>(boot.typeOverrides);
  const [trash, setTrash] = useState<TrashEntry[]>(() => (typeof window === "undefined" ? [] : readTrash(localStorage)));
  const [unsaved, setUnsaved] = useState(boot.unsaved);
  const [toast, setToast] = useState<{ text: string; undo: boolean } | null>(() => (boot.toast ? { text: boot.toast, undo: false } : null));
  const [backupClock, setBackupClock] = useState(0);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>("local");

  const itemsRef = useRef(items);
  const favRef = useRef(gunFavs);
  const typeRef = useRef(typeOverrides);
  const staleRef = useRef(false);
  const unsavedRef = useRef(unsaved);
  const undoRef = useRef<UndoState>(emptyUndo());
  const redoRef = useRef<RedoState | null>(null);
  const trashRef = useRef(trash);
  const toastTimer = useRef(0);
  const cloudEnabledRef = useRef(false);
  const cloudPushTimer = useRef(0);
  const applyingCloudRef = useRef(false);

  const scheduleCloudPush = () => {
    if (!cloudEnabledRef.current || applyingCloudRef.current) return;
    window.clearTimeout(cloudPushTimer.current);
    setCloudStatus("syncing");
    cloudPushTimer.current = window.setTimeout(async () => {
      try {
        const res = await pushCloudSnapshot({
          items: itemsRef.current,
          gunFavorites: favRef.current,
          typeOverrides: typeRef.current,
          trash: trashRef.current,
        });
        if (!res.ok) {
          setCloudStatus("error");
          return;
        }
        if (res.updatedAt) writeCloudSyncAt(localStorage, res.updatedAt);
        if (Array.isArray(res.trash)) {
          const protectedTrash = freshTrash(res.trash, Date.now());
          if (protectedTrash.length !== trashRef.current.length) {
            writeTrash(localStorage, protectedTrash);
            trashRef.current = protectedTrash;
            setTrash(protectedTrash);
          }
        }
        setCloudStatus("synced");
      } catch {
        setCloudStatus("error");
      }
    }, 500);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchCloudSnapshot();
        if (cancelled || !res.configured) return;
        cloudEnabledRef.current = true;
        if (res.error) {
          setCloudStatus("error");
          return;
        }
        const localSyncAt = readCloudSyncAt(localStorage);
        if (!res.snapshot) {
          setCloudStatus("syncing");
          const pushed = await pushCloudSnapshot({
            items: itemsRef.current,
            gunFavorites: favRef.current,
            typeOverrides: typeRef.current,
            trash: trashRef.current,
          });
          if (cancelled) return;
          if (pushed.ok && pushed.updatedAt) {
            writeCloudSyncAt(localStorage, pushed.updatedAt);
            setCloudStatus("synced");
          } else {
            setCloudStatus("error");
          }
          return;
        }
        if (res.snapshot.updatedAt > localSyncAt) {
          applyingCloudRef.current = true;
          try {
            const snap = res.snapshot;
            const prevCount = itemsRef.current.length;
            const nextTrash = freshTrash(snap.trash || [], Date.now());
            writePlans(localStorage, snap.items);
            writeJson(localStorage, GUN_FAV_KEY, snap.gunFavorites);
            writeJson(localStorage, TYPE_OVERRIDE_KEY, snap.typeOverrides);
            writeTrash(localStorage, nextTrash);
            writeCloudSyncAt(localStorage, snap.updatedAt);
            itemsRef.current = snap.items;
            favRef.current = snap.gunFavorites;
            typeRef.current = snap.typeOverrides;
            trashRef.current = nextTrash;
            setItems(snap.items);
            setGunFavs(snap.gunFavorites);
            setTypeOverrides(snap.typeOverrides);
            setTrash(nextTrash);
            if (localSyncAt > 0 || snap.items.length !== prevCount) {
              setToast({ text: "已同步云端最新方案", undo: false });
            }
          } finally {
            applyingCloudRef.current = false;
          }
        }
        setCloudStatus("synced");
      } catch {
        if (!cancelled && cloudEnabledRef.current) setCloudStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(cloudPushTimer.current);
    };
  }, []);

  const markUnsaved = (flag: boolean) => {
    unsavedRef.current = flag;
    setUnsaved(flag);
  };

  const showToast = (text: string, undo = false, keepUndo = false) => {
    if (!undo && !keepUndo) undoRef.current = emptyUndo();
    setToast({ text, undo });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      if (undo) undoRef.current = emptyUndo();
    }, undo ? 6000 : 2200);
  };

  const persistItems = (next: Plan[]) => {
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writePlans(localStorage, next);
    markUnsaved(!ok);
    if (!ok) {
      showToast("还没保存到本机，请立即导出");
      return false;
    }
    redoRef.current = null;
    setBackupClock((value) => value + 1);
    return true;
  };

  const commitItems = (next: Plan[]) => {
    if (!persistItems(next)) return false;
    itemsRef.current = next;
    setItems(next);
    scheduleCloudPush();
    return true;
  };

  const rollbackItems = (prev: Plan[]) => {
    const ok = writePlans(localStorage, prev);
    itemsRef.current = prev;
    setItems(prev);
    markUnsaved(true);
    if (!ok) showToast("列表没能写回本机，请马上导出，不要刷新页面");
    return ok;
  };

  const persistFavs = (next: GunFavorites, silent = false) => {
    if (staleRef.current) {
      if (!silent) showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeJson(localStorage, GUN_FAV_KEY, next);
    if (!ok) {
      markUnsaved(true);
      if (!silent) showToast("还没保存到本机，枪组收藏请立即导出");
      return false;
    }
    redoRef.current = null;
    favRef.current = next;
    setGunFavs(next);
    scheduleCloudPush();
    return true;
  };

  const persistTypes = (next: TypeOverrides, silent = false) => {
    if (staleRef.current) {
      if (!silent) showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeJson(localStorage, TYPE_OVERRIDE_KEY, next);
    if (!ok) {
      markUnsaved(true);
      if (!silent) showToast("还没保存到本机，类型记忆请立即导出");
      return false;
    }
    redoRef.current = null;
    typeRef.current = next;
    setTypeOverrides(next);
    scheduleCloudPush();
    return true;
  };

  const persistTrash = (next: TrashEntry[], skipCloud = false) => {
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return false;
    }
    const ok = writeTrash(localStorage, next);
    if (!ok) {
      markUnsaved(true);
      showToast("回收站没能保存到本机");
      return false;
    }
    redoRef.current = null;
    trashRef.current = next;
    setTrash(next);
    if (!skipCloud) scheduleCloudPush();
    return true;
  };

  const applySnapshot = (snap: Snapshot) => {
    const next = {
      items: snap.items.map((item) => ({ ...item })),
      gunFavorites: { ...snap.gunFavorites },
      typeOverrides: { ...snap.typeOverrides },
    };
    if (!commitItems(next.items)) return false;
    const favOk = persistFavs(next.gunFavorites, true);
    const typeOk = persistTypes(next.typeOverrides, true);
    if (!favOk || !typeOk) {
      showToast("部分数据没能保存到本机，请立即导出");
      return false;
    }
    return true;
  };

  const undo = () => {
    const current = undoRef.current;
    const ui = bridgeOf(bridge);
    window.clearTimeout(toastTimer.current);
    if (current.restored?.length) {
      const entries = current.restored.map((entry) => ({ ...entry, item: { ...entry.item } }));
      const ids = new Set(entries.map((entry) => entry.item.id));
      const prevItems = itemsRef.current;
      const nextItems = current.snapshot
        ? current.snapshot.items.map((item) => ({ ...item }))
        : prevItems.filter((item) => !ids.has(item.id));
      if (!commitItems(nextItems)) return;
      if (!persistTrash(mergeTrashEntries(trashRef.current, entries))) {
        rollbackItems(prevItems);
        return;
      }
      undoRef.current = emptyUndo();
      redoRef.current = { kind: "restore", entries, mode: current.snapshot ? "overwrite" : "duplicate" };
      ui.setTrashOpen(true);
      setToast(null);
      showToast(`已撤回 ${entries.length} 条恢复`);
      return;
    }
    if (current.added?.length) {
      const entries = removalEntries(itemsRef.current, current.added);
      const ids = new Set(current.added);
      if (!commitItems(itemsRef.current.filter((item) => !ids.has(item.id)))) return;
      undoRef.current = emptyUndo();
      if (ui.getEditingId() && ids.has(ui.getEditingId() as string)) ui.setEditingId(null);
      redoRef.current = { kind: "insert", entries };
      setToast(null);
      showToast(`已撤回 ${entries.length} 条新增`);
      return;
    }
    if (current.snapshot) {
      const after = {
        items: itemsRef.current.map((item) => ({ ...item })),
        gunFavorites: { ...favRef.current },
        typeOverrides: { ...typeRef.current },
      };
      if (!applySnapshot(current.snapshot)) return;
      undoRef.current = emptyUndo();
      redoRef.current = { kind: "snapshot", snapshot: after };
      ui.setTrashOpen(false);
      setToast(null);
      return;
    }
    if (!current.batch?.length) return;
    const entries = current.batch.slice().sort((a, b) => a.index - b.index);
    const ids = entries.map((entry) => entry.item.id);
    const trashed = trashRef.current.filter((entry) => ids.includes(entry.item.id)).map((entry) => ({ ...entry, item: { ...entry.item } }));
    const prevItems = itemsRef.current;
    const next = prevItems.slice();
    entries.forEach(({ index, item }) => {
      next.splice(Math.min(index, next.length), 0, item);
    });
    if (!commitItems(next)) return;
    if (!persistTrash(dropTrash(trashRef.current, ids))) {
      rollbackItems(prevItems);
      return;
    }
    undoRef.current = emptyUndo();
    redoRef.current = {
      kind: "stash",
      entries: trashed.length ? trashed : entries.map((entry) => ({ item: { ...entry.item }, deletedAt: Date.now(), index: entry.index })),
    };
    ui.setTrashOpen(false);
    setToast(null);
    const notes = ui.reveal(ids);
    if (notes.length) showToast(notes.join("。"));
  };

  const restoreTrash = (
    ids: string[],
    verb = "已恢复",
    conflictMode?: "overwrite" | "duplicate",
  ): { ok: boolean; conflicts?: TrashEntry[] } => {
    if (staleRef.current) {
      showToast("其他标签页已改过数据，请先刷新，避免覆盖");
      return { ok: false };
    }
    const picked = trashRef.current.filter((entry) => ids.includes(entry.item.id));
    if (!picked.length) return { ok: false };
    const existingIds = new Set(itemsRef.current.map((item) => item.id));
    const conflicts = picked.filter((entry) => existingIds.has(entry.item.id));
    if (conflicts.length > 0 && !conflictMode) {
      return { ok: false, conflicts };
    }
    const prevItems = itemsRef.current;
    const prevSnapshotItems = conflictMode === "overwrite" ? prevItems.map((item) => ({ ...item })) : null;
    const next = prevItems.slice();
    const restoredEntries: TrashEntry[] = [];
    picked
      .slice()
      .sort((a, b) => a.index - b.index)
      .forEach((entry) => {
        const existingIndex = next.findIndex((item) => item.id === entry.item.id);
        if (existingIndex >= 0) {
          if (conflictMode === "overwrite") {
            const copy = { ...entry.item };
            next[existingIndex] = copy;
            restoredEntries.push({ ...entry, item: copy });
          } else {
            const copy = { ...entry.item, id: uid() };
            next.splice(Math.min(Math.max(entry.index, 0), next.length), 0, copy);
            restoredEntries.push({ ...entry, item: copy });
          }
          return;
        }
        const copy = { ...entry.item };
        next.splice(Math.min(Math.max(entry.index, 0), next.length), 0, copy);
        restoredEntries.push({ ...entry, item: copy });
      });
    if (!commitItems(next)) return { ok: false };
    if (!persistTrash(dropTrash(trashRef.current, ids))) {
      rollbackItems(prevItems);
      return { ok: false };
    }
    undoRef.current = {
      batch: null,
      snapshot: prevSnapshotItems
        ? { items: prevSnapshotItems, gunFavorites: { ...favRef.current }, typeOverrides: { ...typeRef.current } }
        : null,
      added: null,
      restored: restoredEntries,
    };
    showToast(`${verb} ${restoredEntries.length} 条`, true);
    return { ok: true };
  };

  const redo = () => {
    const action = redoRef.current;
    if (!action) return;
    const ui = bridgeOf(bridge);
    window.clearTimeout(toastTimer.current);
    if (action.kind === "stash") {
      const ids = action.entries.map((entry) => entry.item.id);
      const idSet = new Set(ids);
      const prevItems = itemsRef.current;
      if (!commitItems(prevItems.filter((item) => !idSet.has(item.id)))) return;
      if (!persistTrash(mergeTrashEntries(trashRef.current, action.entries))) {
        rollbackItems(prevItems);
        return;
      }
      const editingId = ui.getEditingId();
      if (editingId && idSet.has(editingId)) ui.setEditingId(null);
      const hoverId = ui.getHoverId();
      if (hoverId && idSet.has(hoverId)) ui.setHoverId(null);
      undoRef.current = {
        batch: action.entries.map((entry) => ({ index: entry.index, item: { ...entry.item } })),
        snapshot: null,
        added: null,
        restored: null,
      };
      ui.setTrashOpen(true);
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
      if (!commitItems(next)) return;
      undoRef.current = { batch: null, snapshot: null, added: action.entries.map((entry) => entry.item.id), restored: null };
      ui.setTrashOpen(false);
      const notes = ui.reveal(action.entries.map((entry) => entry.item.id));
      const extra = notes.length ? `。${notes.join("。")}` : "";
      showToast(`已重做，加回 ${action.entries.length} 条${extra}`, true);
      return;
    }
    if (action.kind === "snapshot") {
      const before = {
        items: itemsRef.current.map((item) => ({ ...item })),
        gunFavorites: { ...favRef.current },
        typeOverrides: { ...typeRef.current },
      };
      if (!applySnapshot(action.snapshot)) return;
      undoRef.current = { batch: null, snapshot: before, added: null, restored: null };
      ui.setTrashOpen(false);
      showToast("已重做", true);
      return;
    }
    const res = restoreTrash(
      action.entries.map((entry) => entry.item.id),
      "已重做，恢复",
      action.mode,
    );
    if (res.ok) ui.setTrashOpen(false);
  };

  const removeIds = (ids: string[], message: string) => {
    const entries = removalEntries(itemsRef.current, ids);
    if (!entries.length) return false;
    const ui = bridgeOf(bridge);
    const idSet = new Set(ids);
    const prevItems = itemsRef.current;
    if (!commitItems(prevItems.filter((item) => !idSet.has(item.id)))) return false;
    if (!persistTrash(stashPlans(trashRef.current, entries, Date.now()))) {
      rollbackItems(prevItems);
      return false;
    }
    const editingId = ui.getEditingId();
    if (editingId && idSet.has(editingId)) ui.setEditingId(null);
    const hoverId = ui.getHoverId();
    if (hoverId && idSet.has(hoverId)) ui.setHoverId(null);
    undoRef.current = { batch: entries, snapshot: null, added: null, restored: null };
    showToast(message, true);
    return true;
  };

  const clearAllItems = () => {
    if (!itemsRef.current.length) return false;
    const prevItems = itemsRef.current;
    const entries = prevItems.map((item, index) => ({ index, item: { ...item } }));
    if (!commitItems([])) return false;
    if (!persistTrash(stashPlans(trashRef.current, entries, Date.now()))) {
      rollbackItems(prevItems);
      return false;
    }
    const ui = bridgeOf(bridge);
    ui.setEditingId(null);
    ui.setHoverId(null);
    undoRef.current = { batch: entries, snapshot: null, added: null, restored: null };
    showToast("已清空全部方案", true);
    return true;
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

  const purgeTrash = async (ids: string[], password = ""): Promise<{ ok: boolean; error?: string }> => {
    if (!ids.length) return { ok: false, error: "没有可删除的条目" };
    if (cloudEnabledRef.current) {
      try {
        window.clearTimeout(cloudPushTimer.current);
        const res = await purgeCloudTrash(ids, password);
        if (!res.ok) {
          return { ok: false, error: res.error || "密码错误" };
        }
        if (res.updatedAt) writeCloudSyncAt(localStorage, res.updatedAt);
        setCloudStatus("synced");
      } catch {
        return { ok: false, error: "网络异常，彻底删除失败" };
      }
    }
    if (!persistTrash(dropTrash(trashRef.current, ids), true)) {
      return { ok: false, error: "本地保存失败" };
    }
    forgetUndo(new Set(ids));
    showToast(`已彻底删除 ${ids.length} 条`);
    return { ok: true };
  };

  return {
    items,
    setItems,
    gunFavs,
    typeOverrides,
    trash,
    unsaved,
    cloudStatus,
    setUnsaved: markUnsaved,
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
    persistItems,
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
  };
}
