"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TOOL_CATEGORIES, TOOLS_CATALOG, type ToolCategory } from "@/lib/tools-catalog";

function ToolRadar({ accent }: { accent: "cyan" | "violet" }) {
  const stroke = accent === "violet" ? "rgba(167,139,250,0.45)" : "rgba(56,217,245,0.42)";
  const sweep = accent === "violet" ? "#c4b5fd" : "#67e8f9";
  const fill = accent === "violet" ? "rgba(167,139,250,0.22)" : "rgba(56,217,245,0.22)";

  return (
    <svg className="tool-radar" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="26" stroke={stroke} strokeWidth="1.2" />
      <circle cx="32" cy="32" r="17" stroke={stroke} strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.65" />
      <circle cx="32" cy="32" r="8" stroke={stroke} strokeWidth="1" />
      <path d="M32 6v6M32 52v6M6 32h6M52 32h6" stroke={stroke} strokeWidth="1.1" />
      <g className="tool-radar-sweep">
        <path d="M32 32 L32 8 A24 24 0 0 1 52 20 Z" fill={fill} />
        <path d="M32 32 L52 20" stroke={sweep} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <circle cx="32" cy="32" r="2.4" fill={sweep} />
    </svg>
  );
}

export function ToolsHub() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategory>("全部工具");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_CATALOG.filter((item) => {
      if (category !== "全部工具" && item.category !== category) return false;
      if (!q) return true;
      const haystack = [item.title, item.subtitle, item.category, item.badge, ...item.features].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }, [category, query]);

  return (
    <div className="tools-hub">
      <div className="tools-header-row">
        <div className="tools-head">
          <h1>TOOLKIT // 实用工具聚合台</h1>
          <p className="tools-subline">SYSTEM UTILITY ENGINE // LOCAL ACCELERATED</p>
        </div>

        <div className="tools-controls">
          <div className="tools-search">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索工具或指令..."
              aria-label="搜索工具"
            />
          </div>
          <div className="tools-filters" role="tablist" aria-label="工具分类">
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={category === cat ? "tool-filter active" : "tool-filter"}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="tools-empty">
          <p>没有找到匹配「{query}」的工具。</p>
          <button
            type="button"
            className="tool-filter active"
            onClick={() => {
              setQuery("");
              setCategory("全部工具");
            }}
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className="tools-grid">
          {filtered.map((item) => (
            <article key={item.id} className={`tool-card accent-${item.accent}`}>
              <span className="tool-corner tl" aria-hidden="true" />
              <span className="tool-corner tr" aria-hidden="true" />
              <span className="tool-corner bl" aria-hidden="true" />
              <span className="tool-corner br" aria-hidden="true" />

              <div className="tool-card-head">
                <div className="tool-card-titles">
                  <h2>{item.title}</h2>
                  <span className="tool-card-sub">{item.subtitle}</span>
                  <span className="tool-badge">{item.badge}</span>
                </div>

                <div className="tool-card-visual" aria-hidden="true">
                  <div className="tool-mini-eq">
                    {[42, 78, 54, 92, 66, 48].map((h, i) => (
                      <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 120}ms` }} />
                    ))}
                  </div>
                  <ToolRadar accent={item.accent} />
                </div>
              </div>

              <div className="tool-card-bottom">
                <ul className="tool-features">
                  {item.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>

                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`tool-launch-btn ${item.accent}`}
                  >
                    <span>{item.cta || "启动工具"}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <Link href={item.href} className={`tool-launch-btn ${item.accent}`}>
                    <span>{item.cta || "进入"}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
