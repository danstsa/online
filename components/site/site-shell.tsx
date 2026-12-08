"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { contact, nav, site } from "@/lib/site-content";

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => window.setTimeout(() => setOpen(false), 0);

  return (
    <div className="site">
      <header className="site-bar">
        <Link href="/" className="site-mark" onClick={close}>
          <span className="site-brand-dot" aria-hidden="true" />
          <span>{site.name}</span>
        </Link>
        <Suspense fallback={<SiteNavLinks open={open} pathname={null} onNavigate={close} />}>
          <SiteNav open={open} onNavigate={close} />
        </Suspense>
        <div className="site-bar-actions">
          <Link href="/games/delta" className="site-btn site-btn-amber" onClick={close}>
            改枪台
          </Link>
          <Link href="/contact" className="site-btn site-btn-primary" onClick={close}>
            联系
          </Link>
          <button type="button" className="site-menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? "关闭" : "菜单"}
          </button>
        </div>
      </header>
      <main className="site-main">{children}</main>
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
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname && isCurrent(pathname, item.href) ? "page" : undefined}
          onClick={onNavigate}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
