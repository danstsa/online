import type { Metadata, Viewport } from "next";
import { Fira_Code, Space_Grotesk } from "next/font/google";
import type { CSSProperties } from "react";
import { SiteShell } from "@/components/site/site-shell";
import { site } from "@/lib/site-content";
import "./site.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-display",
});

const mono = Fira_Code({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-mono",
});

const systemSansStyle = {
  "--font-sans": '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
} as CSSProperties;

export const metadata: Metadata = {
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#060a12",
  colorScheme: "dark",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${mono.variable}`} style={systemSansStyle}>
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
