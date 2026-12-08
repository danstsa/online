import type { Metadata, Viewport } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { site } from "@/lib/site-content";
import "./site.css";

export const metadata: Metadata = {
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
