"use client";

import { useEffect, useRef, useState } from "react";
import { TRASH_TTL, TYPE_NAME } from "@/lib/catalog";
import { displayPrice } from "@/lib/prices";
import type { TrashEntry } from "@/lib/types";

function daysLeft(deletedAt: number) {
  return Math.max(1, Math.ceil((deletedAt + TRASH_TTL - Date.now()) / 86400000));
}

export function TrashBoard({
  entries,
  onRestore,
  onPurge,
  onClear,
  onHover,
}: {
  entries: TrashEntry[];
  onRestore: (ids: string[]) => void;
  onPurge: (ids: string[]) => void;
  onClear: () => void;
  onHover: (id: string | null) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const ids = entries.map((entry) => entry.item.id);
  const idsRef = useRef(ids);
  const selected = picked.filter((id) => ids.includes(id));
  const allOn = ids.length > 0 && selected.length === ids.length;

  useEffect(() => {
    idsRef.current = ids;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing || event.key === "Process") return;
      if (event.key.toLowerCase() !== "a" || event.altKey || event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        if (target.isContentEditable || /^(TEXTAREA|SELECT)$/.test(target.tagName)) return;
        if (target.tagName === "INPUT" && (target as HTMLInputElement).type !== "checkbox") return;
      }
      if (document.getElementById("confirmOverlay")?.classList.contains("show")) return;
      event.preventDefault();
      const current = idsRef.current;
      if (!current.length) return;
      setPicked(current);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (!entries.length) {
    return (
      <div id="board">
        <div className="board-empty">
          <h3>回收站是空的</h3>
          <p>删除的方案会在这里保留 7 天。</p>
        </div>
      </div>
    );
  }

  return (
    <div id="board">
      <div className="trash-ops">
        <label className="trash-all">
          <input type="checkbox" checked={allOn} onChange={() => setPicked(allOn ? [] : ids)} />
          <span>全选</span>
        </label>
        <div className="trash-actions">
          <button type="button" className="btn-restore-sel" disabled={!selected.length} onClick={() => onRestore(selected)}>
            恢复所选
          </button>
          <button type="button" className="btn-danger" disabled={!selected.length} onClick={() => onPurge(selected)}>
            彻底删除
          </button>
          <button type="button" className="btn-danger" onClick={onClear}>
            一键清空
          </button>
        </div>
        <span className="trash-meta">
          已选 {selected.length} / 共 {entries.length} 项
        </span>
      </div>
      <div className="trash-list">
        {entries.map((entry) => {
          const price = displayPrice(entry.item.price);
          const title = (entry.item.note || "").trim() || "未命名方案";
          const isSelected = selected.includes(entry.item.id);
          return (
            <div
              key={entry.item.id}
              className={isSelected ? "trash-row is-selected" : "trash-row"}
              onPointerEnter={() => onHover(entry.item.id)}
              onPointerLeave={() => onHover(null)}
            >
              <label>
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() =>
                    setPicked((current) =>
                      current.includes(entry.item.id)
                        ? current.filter((item) => item !== entry.item.id)
                        : [...current, entry.item.id],
                    )
                  }
                />
                <span className="trash-info">
                  <b>
                    {entry.item.name} · {title}
                  </b>
                  <small>
                    {TYPE_NAME[entry.item.type] || "特殊"} · {price.text}
                    {price.unit || ""} · 还剩 {daysLeft(entry.deletedAt)} 天
                  </small>
                </span>
              </label>
              <button type="button" className="trash-restore" onClick={() => onRestore([entry.item.id])}>
                恢复
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
