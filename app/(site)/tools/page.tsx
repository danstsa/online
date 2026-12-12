import type { Metadata } from "next";
import Link from "next/link";
import { ToolsHub } from "@/components/site/tools-hub";

export const metadata: Metadata = {
  title: "工具聚合台",
  description: "TOOLKIT // 实用工具聚合台，集合常用浏览器端在线工具。",
};

export default function ToolsPage() {
  return (
    <section className="tools-page">
      <div className="tools-topbar site-rise site-rise-1">
        <Link href="/" className="site-back">
          ← 返回概览
        </Link>
      </div>
      <div className="site-rise site-rise-2">
        <ToolsHub />
      </div>
    </section>
  );
}
