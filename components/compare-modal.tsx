import { useEffect, useRef, useState } from "react";
import type { Plan } from "@/lib/types";

export function CompareModal({
  open,
  title,
  note,
  items,
  onClose,
  onCopy,
  onInvalid,
}: {
  open: boolean;
  title: string;
  note: string;
  items: Plan[];
  onClose: () => void;
  onCopy: (id: string) => void;
  onInvalid: () => void;
}) {
  const [chosen, setChosen] = useState<Plan[] | null>(items.length >= 2 && items.length <= 4 ? items : null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      prev?.focus();
    };
  }, [open]);

  const list = chosen;

  return (
    <div
      className={`overlay${open ? " show" : ""}`}
      id="compareOverlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compareTitle"
      aria-hidden={!open}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" style={{ width: "min(860px,100%)" }}>
        <h3 id="compareTitle">{title}</h3>
        <p className="sub" id="compareNote">
          {note}
        </p>
        <div id="compareBody">
          {list ? (
            <div className="compare-row">
              {list.map((item) => (
                <article key={item.id} className="compare-card">
                  <p>
                    <strong>{item.note || "未命名方案"}</strong>
                  </p>
                  <p>{item.price || "未标价"}</p>
                  <p>{item.code || "（空）"}</p>
                  <button type="button" onClick={() => onCopy(item.id)}>
                    复制这套
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="compare-pick">
              {items.map((item) => (
                <label key={item.id}>
                  <input type="checkbox" value={item.id} /> {item.note || "未命名方案"} · {item.price || "未标价"}
                </label>
              ))}
              <button
                type="button"
                id="compareGo"
                onClick={(event) => {
                  const body = event.currentTarget.closest("#compareBody");
                  const ids = [...(body?.querySelectorAll("input:checked") || [])].map((input) => (input as HTMLInputElement).value);
                  if (ids.length < 2 || ids.length > 4) {
                    onInvalid();
                    return;
                  }
                  setChosen(items.filter((item) => ids.includes(item.id)));
                }}
              >
                对比所选（2–4 套）
              </button>
            </div>
          )}
        </div>
        <div className="modal-ops">
          <button ref={closeRef} id="compareClose" type="button" onClick={onClose}>
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
