import type { Metadata, Viewport } from "next";
import { Fira_Code, Noto_Sans_SC, Space_Grotesk } from "next/font/google";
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

const sans = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-sans",
});

export const metadata: Metadata = {
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#060a12",
  colorScheme: "dark",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${mono.variable} ${sans.variable}`}>
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
