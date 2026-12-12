import { TYPES, TYPE_COLOR } from "@/lib/catalog";
import { CategoryIcon } from "./category-icon";

export function CategoryAside({
  active,
  counts,
  onPick,
}: {
  active: string;
  counts: Record<string, number>;
  onPick: (id: string) => void;
}) {
  return (
    <aside>
      <div className="aside-head">
        <div className="aside-label">WEAPON CLASS</div>
        <svg className="aside-radar" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="15" stroke="rgba(56,217,245,0.28)" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="9" stroke="rgba(167,139,250,0.32)" strokeWidth="1" strokeDasharray="2 2" />
          <g className="radar-sweep-sm">
            <path d="M18 18 L18 5 A13 13 0 0 1 29 11 Z" fill="rgba(56,217,245,0.25)" />
            <path d="M18 18 L29 11" stroke="#38d9f5" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <circle cx="18" cy="18" r="2" fill="#38d9f5" />
        </svg>
      </div>
      <div id="cats">
        {TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            className={`cat${active === type.id ? " active" : ""}`}
            style={{ ["--accent" as string]: TYPE_COLOR[type.id] }}
            onClick={() => onPick(type.id)}
          >
            <CategoryIcon id={type.id} />
            <b>{type.name}</b>
            <span className="count">{counts[type.id] || 0}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
