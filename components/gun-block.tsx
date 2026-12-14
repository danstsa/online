import { memo } from "react";
import { TYPE_COLOR, TYPE_NAME } from "@/lib/catalog";
import type { Plan } from "@/lib/types";
import { PlanCard } from "./plan-card";
import { StarIcon } from "./star-icon";

export const GunBlock = memo(function GunBlock({
  name,
  type,
  plans,
  favorited,
  collapsed,
  highlight,
  onToggleGun,
  onToggleCollapse,
  onCompare,
  onRetype,
  onToggleFav,
  onShare,
  onEdit,
  onDelete,
  onCopy,
  onCommitNote,
  onCommitPrice,
  onHover,
}: {
  name: string;
  type: string;
  plans: Plan[];
  favorited: boolean;
  collapsed: boolean;
  highlight: string[];
  onToggleGun: (name: string) => void;
  onToggleCollapse: (name: string) => void;
  onCompare: (name: string, type: string) => void;
  onRetype: (name: string) => void;
  onToggleFav: (id: string) => void;
  onShare: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCopy: (id: string) => Promise<boolean>;
  onCommitNote: (id: string, value: string) => void;
  onCommitPrice: (id: string, value: string) => void;
  onHover: (id: string | null) => void;
}) {
  const accent = TYPE_COLOR[type] || TYPE_COLOR.other;
  return (
    <section className="gun-block">
      <div className="gun-head">
        <button
          type="button"
          className={`btn-fav${favorited ? " on" : ""}`}
          aria-pressed={favorited}
          aria-label={favorited ? "取消收藏该枪" : "收藏该枪"}
          onClick={() => onToggleGun(name)}
        >
          <StarIcon />
        </button>
        <h2>{name}</h2>
        <span className="tag">
          {TYPE_NAME[type] || "特殊"} · {plans.length} 套
        </span>
        {plans.length >= 2 ? (
          <button type="button" className="tag-btn" onClick={() => onCompare(name, type)}>
            对比
          </button>
        ) : null}
        <button type="button" className="tag-btn" onClick={() => onRetype(name)}>
          改分类
        </button>
        <button
          type="button"
          className="tag-btn gun-collapse-btn"
          aria-expanded={!collapsed}
          onClick={() => onToggleCollapse(name)}
        >
          {collapsed ? "展开" : "收起"}
        </button>
      </div>
      {collapsed ? null : (
        <>
          {name === "未识别" ? <p className="unknown-hint">未识别枪名。点「编辑」或「改分类」纠正，之后同名会沿用。</p> : null}
          <div className="cards">
            {plans.map((item) => (
              <PlanCard
                key={item.id}
                item={item}
                accent={accent}
                highlighted={highlight.includes(item.id)}
                onToggleFav={onToggleFav}
                onShare={onShare}
                onEdit={onEdit}
                onDelete={onDelete}
                onCopy={onCopy}
                onCommitNote={onCommitNote}
                onCommitPrice={onCommitPrice}
                onHover={onHover}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
});
