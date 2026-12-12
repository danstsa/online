"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { contact, nav, site } from "@/lib/site-content";

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function EmblemIcon() {
  return (
    <svg className="site-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.45" />
      <circle cx="20" cy="20" r="12" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 3" />
      <circle cx="20" cy="20" r="6" stroke="#a78bfa" strokeWidth="1.2" strokeOpacity="0.8" />
      <path d="M20 3v34M3 20h34" stroke="rgba(56,217,245,0.28)" strokeWidth="0.9" />
      <g className="emblem-sweep">
        <path d="M20 20 L20 6 A14 14 0 0 1 32 13 Z" fill="rgba(56,217,245,0.32)" />
        <path d="M20 20 L32 13" stroke="#67e8f9" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <circle cx="20" cy="20" r="2.3" fill="#67e8f9" />
    </svg>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => window.setTimeout(() => setOpen(false), 0);

  return (
    <div className="site">
      <div className="site-ambient" aria-hidden="true" />
      <header className="site-bar-wrap">
        <div className="site-bar">
          <Link href="/" prefetch={false} className="site-mark" aria-label={site.name} onClick={close}>
            <EmblemIcon />
            <span className="site-mark-text">{site.name}</span>
          </Link>
          <Suspense fallback={<SiteNavLinks open={open} pathname={null} onNavigate={close} />}>
            <SiteNav open={open} onNavigate={close} />
          </Suspense>
          <div className="site-bar-actions">
            <Link href="/contact" prefetch={false} className="site-connect-btn" onClick={close}>
              <span className="site-connect-dot" aria-hidden="true" />
              <span>CONNECT</span>
            </Link>
            <button type="button" className="site-menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
              {open ? "关闭" : "菜单"}
            </button>
          </div>
        </div>
      </header>

      <main className="site-main">{children}</main>

      <section className="site-status-wrap" aria-label="系统状态">
        <div className="site-status-bar">
          <div className="status-pill status-online">
            <span className="status-dot" aria-hidden="true" />
            <span>ONLINE / TAIPEI</span>
          </div>
          <div className="status-pill status-active">
            <svg className="status-ring" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.5" />
              <circle
                cx="12"
                cy="12"
                r="9"
                fill="none"
                stroke="#38d9f5"
                strokeWidth="2.5"
                strokeDasharray="53"
                strokeDashoffset="4"
                strokeLinecap="round"
                transform="rotate(-90 12 12)"
              />
            </svg>
            <span>94% ACTIVE</span>
          </div>
          <div className="status-wave" aria-hidden="true">
            <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="wave-svg">
              <defs>
                <linearGradient id="waveCyan" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38d9f5" stopOpacity="0.25" />
                  <stop offset="35%" stopColor="#38d9f5" stopOpacity="0.95" />
                  <stop offset="70%" stopColor="#a78bfa" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#38d9f5" stopOpacity="0.25" />
                </linearGradient>
                <linearGradient id="waveViolet" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.2" />
                  <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#38d9f5" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              <line x1="0" y1="20" x2="1200" y2="20" stroke="rgba(56,217,245,0.16)" strokeWidth="1" />
              <g className="wave-track wave-track-1">
                <path
                  d="M0 20 Q 37.5 6, 75 20 T 150 20 T 225 20 T 300 20 T 375 20 T 450 20 T 525 20 T 600 20 T 675 20 T 750 20 T 825 20 T 900 20 T 975 20 T 1050 20 T 1125 20 T 1200 20"
                  fill="none"
                  stroke="url(#waveCyan)"
                  strokeWidth="2"
                />
              </g>
              <g className="wave-track wave-track-2">
                <path
                  d="M0 20 Q 50 32, 100 20 T 200 20 T 300 20 T 400 20 T 500 20 T 600 20 T 700 20 T 800 20 T 900 20 T 1000 20 T 1100 20 T 1200 20"
                  fill="none"
                  stroke="url(#waveViolet)"
                  strokeWidth="1.5"
                />
              </g>
            </svg>
          </div>
        </div>
      </section>

      <footer className="site-foot">
        <p>联系 · 索引</p>
        <div>
          {contact.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
              <span>{item.value}</span>
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}

function SiteNav({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  return <SiteNavLinks open={open} pathname={pathname} onNavigate={onNavigate} />;
}

function SiteNavLinks({
  open,
  pathname,
  onNavigate,
}: {
  open: boolean;
  pathname: string | null;
  onNavigate: () => void;
}) {
  return (
    <nav className={open ? "site-nav is-open" : "site-nav"} aria-label="分类">
      {nav.map((item, index) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={false}
          aria-current={pathname && isCurrent(pathname, item.href) ? "page" : undefined}
          onClick={onNavigate}
        >
          <span className="site-nav-num">{String(index + 1).padStart(2, "0")}/</span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
