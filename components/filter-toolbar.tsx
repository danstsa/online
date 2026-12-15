import type { PriceBand } from "@/lib/types";

const PRICES: { id: PriceBand; label: string }[] = [
  { id: "all", label: "不限价格" },
  { id: "none", label: "未标价" },
  { id: "low", label: "30万以下" },
  { id: "mid", label: "30–60万" },
  { id: "high", label: "60万以上" },
];

export function FilterToolbar({
  favOnly,
  hipfireOnly,
  priceBand,
  filtering,
  status,
  onView,
  onToggleHipfire,
  onPrice,
  onClear,
  trashCount,
  trashOpen,
  onOpenTrash,
}: {
  favOnly: boolean;
  hipfireOnly: boolean;
  priceBand: PriceBand;
  filtering: boolean;
  status: string;
  onView: (fav: boolean) => void;
  onToggleHipfire: () => void;
  onPrice: (band: PriceBand) => void;
  onClear: () => void;
  trashCount: number;
  trashOpen: boolean;
  onOpenTrash: () => void;
}) {
  return (
    <div className="toolbar">
      <div className="view-switch" id="viewSwitch">
        <button type="button" data-view="all" className={!favOnly && !trashOpen ? "active" : ""} onClick={() => onView(false)}>
          全部
        </button>
        <button type="button" data-view="fav" className={favOnly && !trashOpen ? "active" : ""} onClick={() => onView(!favOnly)}>
          收藏
        </button>
        <button
          type="button"
          data-view="hipfire"
          aria-pressed={hipfireOnly && !trashOpen}
          className={hipfireOnly && !trashOpen ? "active" : ""}
          onClick={onToggleHipfire}
        >
          腰射
        </button>
      </div>
      <div className="price-switch" id="priceSwitch">
        {PRICES.map((item) => (
          <button
            key={item.id}
            type="button"
            data-price={item.id}
            className={priceBand === item.id ? "active" : ""}
            onClick={() => onPrice(priceBand === item.id && item.id !== "all" ? "all" : item.id)}
          >
            {item.label}
          </button>
        ))}
        <button type="button" id="trashBtn" className={trashOpen ? "active" : ""} aria-pressed={trashOpen} onClick={onOpenTrash}>
          回收站{trashCount ? ` ${trashCount}` : ""}
        </button>
      </div>
      <button type="button" id="clearFilters" hidden={!filtering} onClick={onClear}>
        清除筛选
      </button>
      <div className="hint" id="status">
        {status}
      </div>
      <span className="sort-hint" hidden={trashOpen}>
        同枪方案按价格从高到低
      </span>
    </div>
  );
}
