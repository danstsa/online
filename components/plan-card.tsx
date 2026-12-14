import { memo, useEffect, useRef, useState } from "react";
import { resolveGunSkin } from "@/lib/gun-skins";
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

export const PlanCard = memo(function PlanCard({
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
  const [copyFlash, setCopyFlash] = useState(false);
  const [favBurst, setFavBurst] = useState(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const favTimerRef = useRef<number | null>(null);
  const priceView = displayPrice(item.price);
  const note = (item.note || "").trim();
  const skin = resolveGunSkin(item.name, item.type);
  const cal = skin.calibration;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (favTimerRef.current) window.clearTimeout(favTimerRef.current);
    };
  }, []);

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
      className={`card${highlighted ? " is-new" : ""}${copyFlash ? " is-copied-flash" : ""}`}
      data-id={item.id}
      style={{
        ["--accent" as string]: accent,
        ["--price-color" as string]: cal.priceColor,
        ["--price-border" as string]: cal.priceBorder,
      }}
      onPointerEnter={() => onHover(item.id)}
      onPointerLeave={() => onHover(null)}
    >
      <div
        className="card-skin-bg"
        aria-hidden="true"
        style={{
          ["--skin-tint" as string]: skin.tint,
          ["--skin-top" as string]: cal.top,
          ["--skin-left" as string]: cal.left,
          ["--skin-width" as string]: cal.width,
          ["--skin-max-height" as string]: cal.maxHeight,
          ["--skin-opacity" as string]: String(cal.opacity),
          ["--skin-brightness" as string]: String(cal.brightness),
          ["--skin-contrast" as string]: String(cal.contrast),
        }}
      >
        {skin.image ? <img src={skin.image} alt="" loading="lazy" /> : null}
      </div>
      <svg className="card-radar" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="24" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
        <circle cx="32" cy="32" r="15" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
        <path d="M32 6 V11 M58 32 H53 M32 58 V53 M6 32 H11" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
        <g className="card-radar-sweep">
          <path d="M32 32 L32 8 A24 24 0 0 1 52 20 Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M32 32 L52 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <circle cx="32" cy="32" r="2.4" fill="currentColor" />
      </svg>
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
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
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
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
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
          if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
          if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
          setCopied(true);
          setCopyFlash(true);
          flashTimerRef.current = window.setTimeout(() => setCopyFlash(false), 360);
          copyTimerRef.current = window.setTimeout(() => setCopied(false), 1200);
        }}
      >
        {item.code || "（空）"}
      </button>
      <div className="card-ops">
        <button
          type="button"
          className={`btn-fav${item.favorite ? " on" : ""}${favBurst ? " is-burst" : ""}`}
          aria-pressed={item.favorite}
          aria-label={item.favorite ? "取消收藏" : "收藏"}
          onClick={() => {
            if (favTimerRef.current) window.clearTimeout(favTimerRef.current);
            setFavBurst(true);
            favTimerRef.current = window.setTimeout(() => setFavBurst(false), 550);
            onToggleFav(item.id);
          }}
        >
          <StarIcon />
        </button>
        <button type="button" className="btn-share" onClick={() => onShare(item.id)}>
          分享
        </button>
        <button type="button" className="btn-edit" onClick={() => onEdit(item.id)}>
          编辑
        </button>
        <button type="button" className="btn-del" onClick={() => onDelete(item.id)}>
          删除
        </button>
      </div>
    </article>
  );
});
