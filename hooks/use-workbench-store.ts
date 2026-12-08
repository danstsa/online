"use client";

import { useRef, useState, type RefObject } from "react";
import { GUN_FAV_KEY, TYPE_OVERRIDE_KEY } from "@/lib/catalog";
import { removalEntries } from "@/lib/restore";
import { bootFromStorage, writeJson, writePlans } from "@/lib/storage";
import { dropTrash, readTrash, stashPlans, writeTrash } from "@/lib/trash";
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
  | { kind: "restore"; entries: TrashEntry[] };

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

  const itemsRef = useRef(items);
  const favRef = useRef(gunFavs);
  const typeRef = useRef(typeOverrides);
  const staleRef = useRef(false);
  const unsavedRef = useRef(unsaved);
  const undoRef = useRef<UndoState>(emptyUndo());
  const redoRef = useRef<RedoState | null>(null);
  const trashRef = useRef(trash);
  const toastTimer = useRef(0);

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
    const next = {
      items: snap.items.map((item) => ({ ...item })),
      gunFavorites: { ...snap.gunFavorites },
      typeOverrides: { ...snap.typeOverrides },
    };
    itemsRef.current = next.items;
    setItems(next.items);
    persistItems(next.items);
    persistFavs(next.gunFavorites, true);
    persistTypes(next.typeOverrides, true);
  };

  const undo = () => {
    const current = undoRef.current;
    const ui = bridgeOf(bridge);
    window.clearTimeout(toastTimer.current);
    if (current.restored?.length) {
      const entries = current.restored.map((entry) => ({ ...entry, item: { ...entry.item } }));
      const ids = new Set(entries.map((entry) => entry.item.id));
      undoRef.current = emptyUndo();
      commitItems(itemsRef.current.filter((item) => !ids.has(item.id)));
      persistTrash(mergeTrashEntries(trashRef.current, entries));
      redoRef.current = { kind: "restore", entries };
      ui.setTrashOpen(true);
      setToast(null);
      showToast(`已撤回 ${entries.length} 条恢复`);
      return;
    }
    if (current.added?.length) {
      const entries = removalEntries(itemsRef.current, current.added);
      const ids = new Set(current.added);
      undoRef.current = emptyUndo();
      if (ui.getEditingId() && ids.has(ui.getEditingId() as string)) ui.setEditingId(null);
      commitItems(itemsRef.current.filter((item) => !ids.has(item.id)));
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
      undoRef.current = emptyUndo();
      applySnapshot(current.snapshot);
      redoRef.current = { kind: "snapshot", snapshot: after };
      ui.setTrashOpen(false);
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
    ui.setTrashOpen(false);
    setToast(null);
    const notes = ui.reveal(ids);
    if (notes.length) showToast(notes.join("。"));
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

  const redo = () => {
    const action = redoRef.current;
    if (!action) return;
    const ui = bridgeOf(bridge);
    window.clearTimeout(toastTimer.current);
    if (action.kind === "stash") {
      const ids = action.entries.map((entry) => entry.item.id);
      const idSet = new Set(ids);
      const editingId = ui.getEditingId();
      if (editingId && idSet.has(editingId)) ui.setEditingId(null);
      const hoverId = ui.getHoverId();
      if (hoverId && idSet.has(hoverId)) ui.setHoverId(null);
      commitItems(itemsRef.current.filter((item) => !idSet.has(item.id)));
      persistTrash(mergeTrashEntries(trashRef.current, action.entries));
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
      commitItems(next);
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
      applySnapshot(action.snapshot);
      undoRef.current = { batch: null, snapshot: before, added: null, restored: null };
      ui.setTrashOpen(false);
      showToast("已重做", true);
      return;
    }
    restoreTrash(
      action.entries.map((entry) => entry.item.id),
      "已重做，恢复",
    );
    ui.setTrashOpen(false);
  };

  const removeIds = (ids: string[], message: string) => {
    const entries = removalEntries(itemsRef.current, ids);
    if (!entries.length) return;
    const ui = bridgeOf(bridge);
    const idSet = new Set(ids);
    const editingId = ui.getEditingId();
    if (editingId && idSet.has(editingId)) ui.setEditingId(null);
    const hoverId = ui.getHoverId();
    if (hoverId && idSet.has(hoverId)) ui.setHoverId(null);
    commitItems(itemsRef.current.filter((item) => !idSet.has(item.id)));
    persistTrash(stashPlans(trashRef.current, entries, Date.now()));
    undoRef.current = { batch: entries, snapshot: null, added: null, restored: null };
    showToast(message, true);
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

  return {
    items,
    setItems,
    gunFavs,
    typeOverrides,
    trash,
    unsaved,
    setUnsaved,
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
    restoreTrash,
    purgeTrash,
  };
}
