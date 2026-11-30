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
      <div className="aside-label">WEAPON CLASS</div>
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
