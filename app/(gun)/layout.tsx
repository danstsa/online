import type { Viewport } from "next";
import { Fira_Code, Fira_Sans, Space_Grotesk } from "next/font/google";
import type { CSSProperties } from "react";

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

const ui = Fira_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-ui",
});

const systemSansStyle = {
  "--font-sans": '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
} as CSSProperties;

export const viewport: Viewport = {
  themeColor: "#060a12",
  colorScheme: "dark",
};

export default function GunLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`gun-page ${display.variable} ${mono.variable} ${ui.variable}`} style={systemSansStyle}>
      {children}
    </div>
  );
}
