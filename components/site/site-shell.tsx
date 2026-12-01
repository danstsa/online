"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { contact, nav, site } from "@/lib/site-content";

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="site">
      <header className="site-bar">
        <Link href="/" className="site-mark" onClick={() => window.setTimeout(() => setOpen(false), 0)}>
          {site.name}
        </Link>
        <nav className={open ? "site-nav is-open" : "site-nav"} aria-label="分类">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
              onClick={() => window.setTimeout(() => setOpen(false), 0)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="site-bar-actions">
          <Link href="/contact" className="site-btn site-btn-primary" onClick={() => window.setTimeout(() => setOpen(false), 0)}>
            联系
          </Link>
          <button type="button" className="site-menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? "关闭" : "菜单"}
          </button>
        </div>
      </header>
      <main className="site-main">{children}</main>
      <footer className="site-foot">
        <p>联系</p>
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
