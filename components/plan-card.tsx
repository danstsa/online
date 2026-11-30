import { useEffect, useRef, useState } from "react";
import { displayPrice } from "@/lib/prices";
import type { Plan } from "@/lib/types";
import { StarIcon } from "./star-icon";

function PriceText({ price }: { price: string }) {
  const view = displayPrice(price);
  if (view.empty || view.raw) return <>{view.text}</>;
  return (
    <>
      {view.text}
      {view.unit ? <small>{view.unit}</small> : null}
    </>
  );
}

export function PlanCard({
  item,
  accent,
  highlighted,
  onToggleFav,
  onShare,
  onEdit,
  onDelete,
  onCopy,
  onCommitNote,
  onCommitPrice,
  onHover,
}: {
  item: Plan;
  accent: string;
  highlighted: boolean;
  onToggleFav: (id: string) => void;
  onShare: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCopy: (id: string) => Promise<boolean>;
  onCommitNote: (id: string, value: string) => void;
  onCommitPrice: (id: string, value: string) => void;
  onHover: (id: string | null) => void;
}) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteValue, setNoteValue] = useState(item.note || "");
  const [priceOpen, setPriceOpen] = useState(false);
  const [priceValue, setPriceValue] = useState(item.price || "");
  const [copied, setCopied] = useState(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const priceView = displayPrice(item.price);
  const note = (item.note || "").trim();

  useEffect(() => {
    if (noteOpen) {
      noteRef.current?.focus();
      noteRef.current?.select();
    }
  }, [noteOpen]);

  useEffect(() => {
    if (priceOpen) {
      priceRef.current?.focus();
      priceRef.current?.select();
    }
  }, [priceOpen]);

  return (
    <article
      className={`card${highlighted ? " is-new" : ""}`}
      data-id={item.id}
      style={{ ["--accent" as string]: accent }}
      onPointerEnter={() => onHover(item.id)}
      onPointerLeave={() => onHover(null)}
    >
      <div className="card-top">
        <button
          type="button"
          className={`note-title${note ? "" : " empty"}${noteOpen ? " editing" : ""}`}
          onClick={() => {
            setPriceOpen(false);
            setNoteValue(item.note || "");
            setNoteOpen(true);
          }}
        >
          {note || "未命名方案"}
        </button>
        <input
          ref={noteRef}
          className={`note-input${noteOpen ? " editing" : ""}`}
          value={noteValue}
          placeholder="备注，如性价比高"
          aria-label="备注"
          onChange={(event) => setNoteValue(event.target.value)}
          onBlur={() => {
            setNoteOpen(false);
            onCommitNote(item.id, noteValue);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
        <button
          type="button"
          className={`price${priceView.empty ? " empty" : ""}${priceOpen ? " editing" : ""}`}
          title="点击修改价格"
          onClick={() => {
            setNoteOpen(false);
            setPriceValue(item.price || "");
            setPriceOpen(true);
          }}
        >
          <PriceText price={item.price} />
        </button>
        <input
          ref={priceRef}
          className={`price-input${priceOpen ? " editing" : ""}`}
          value={priceValue}
          inputMode="decimal"
          enterKeyHint="done"
          placeholder="30w"
          aria-label="价格"
          onChange={(event) => setPriceValue(event.target.value)}
          onBlur={() => {
            setPriceOpen(false);
            onCommitPrice(item.id, priceValue);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
      </div>
      <button
        type="button"
        className={`code-line${copied ? " copied" : ""}`}
        title="点击复制"
        onClick={async () => {
          const ok = await onCopy(item.id);
          if (!ok) return;
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        }}
      >
        {item.code || "（空）"}
      </button>
      <div className="card-ops">
        <button
          type="button"
          className={`btn-fav${item.favorite ? " on" : ""}`}
          aria-pressed={item.favorite}
          aria-label={item.favorite ? "取消收藏" : "收藏"}
          onClick={() => onToggleFav(item.id)}
        >
          <StarIcon />
        </button>
        <button type="button" onClick={() => onShare(item.id)}>
          分享
        </button>
        <button type="button" onClick={() => onEdit(item.id)}>
          编辑
        </button>
        <button type="button" className="btn-del" onClick={() => onDelete(item.id)}>
          删除
        </button>
      </div>
    </article>
  );
}
