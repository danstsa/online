import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { site } from "@/lib/site-content";

export const metadata: Metadata = {
  description: site.description,
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
