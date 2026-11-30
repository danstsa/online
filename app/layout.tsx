import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "三角洲改枪台",
  description: "烽火地带改枪码台 · 自动分类归档",
  applicationName: "三角洲改枪台",
  appleWebApp: { capable: true, title: "三角洲改枪台" },
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#121212",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.toggle("is-android",/Android/i.test(navigator.userAgent||""))`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
