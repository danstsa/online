"use client";

import { useEffect, type Dispatch, type RefObject, type SetStateAction } from "react";
import { APP_BUILD, GUN_FAV_KEY, STORAGE_KEY, TRASH_KEY, TYPE_OVERRIDE_KEY } from "@/lib/catalog";
import { syncViewport } from "@/lib/browser";
import type { RedoState, UndoState } from "./use-workbench-store";

type Events = {
  searchTimer: RefObject<number>;
  focusTimer: RefObject<number>;
  suppressScroll: RefObject<boolean>;
  hoverRef: RefObject<string | null>;
  undoRef: RefObject<UndoState>;
  redoRef: RefObject<RedoState | null>;
  staleRef: RefObject<boolean>;
  unsavedRef: RefObject<boolean>;
  menuRef: RefObject<boolean>;
  confirmRef: RefObject<unknown>;
  compareRef: RefObject<unknown>;
  editingRef: RefObject<string | null>;
  trashOpenRef: RefObject<boolean>;
  undoActionRef: RefObject<() => void>;
  redoActionRef: RefObject<() => void>;
  exportActionRef: RefObject<() => void>;
  pasteActionRef: RefObject<() => void>;
  copyActionRef: RefObject<(id: string) => void>;
  toastActionRef: RefObject<(text: string, undo?: boolean) => void>;
  askDeleteRef: RefObject<(id: string) => void>;
  setStale: Dispatch<SetStateAction<boolean>>;
  setMenuOpen: Dispatch<SetStateAction<boolean>>;
  setCompare: (value: null) => void;
  setEditingId: Dispatch<SetStateAction<string | null>>;
  setConfirm: (value: null) => void;
  setTrashOpen: Dispatch<SetStateAction<boolean>>;
  setQueryInput: Dispatch<SetStateAction<string>>;
  setQuery: Dispatch<SetStateAction<string>>;
  setUpdateReady: Dispatch<SetStateAction<boolean>>;
};

export function useWorkbenchEvents(events: Events) {
  const {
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
  } = events;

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
      const activeCardId = () => {
        if (hoverRef.current) return hoverRef.current;
        const active = document.activeElement;
        if (active instanceof Element) {
          return active.closest("article.card[data-id]")?.getAttribute("data-id") || null;
        }
        return null;
      };
      if ((event.key === "Delete" || event.key === "Backspace") && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target;
        if (target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
        if (compareRef.current || confirmRef.current || editingRef.current || trashOpenRef.current || menuRef.current) return;
        const id = activeCardId();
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
            const id = activeCardId();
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
  }, [
    askDeleteRef,
    compareRef,
    confirmRef,
    copyActionRef,
    editingRef,
    exportActionRef,
    focusTimer,
    hoverRef,
    menuRef,
    pasteActionRef,
    redoActionRef,
    redoRef,
    searchTimer,
    setCompare,
    setConfirm,
    setEditingId,
    setMenuOpen,
    setQuery,
    setQueryInput,
    setStale,
    setTrashOpen,
    setUpdateReady,
    staleRef,
    suppressScroll,
    toastActionRef,
    trashOpenRef,
    undoActionRef,
    undoRef,
    unsavedRef,
  ]);
}
