import type { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#f5f5f7",
  colorScheme: "light",
};

export default function GunLayout({ children }: { children: React.ReactNode }) {
  return <div className="gun-page">{children}</div>;
}
