import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://danstsa.top"),
  title: { default: "danstsa", template: "%s · danstsa" },
  description: "danstsa 的个人站。项目、游戏工具和联系方式。",
  applicationName: "danstsa",
  openGraph: {
    title: "danstsa",
    description: "danstsa 的个人站。项目、游戏工具和联系方式。",
    url: "https://danstsa.top",
    siteName: "danstsa",
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "danstsa",
    description: "danstsa 的个人站。项目、游戏工具和联系方式。",
  },
  appleWebApp: { capable: true, title: "danstsa" },
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060a12",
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
