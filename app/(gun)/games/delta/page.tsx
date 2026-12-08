import type { Metadata } from "next";
import Link from "next/link";
import { WorkbenchLoader } from "@/components/workbench-loader";
import "../../workbench.css";

export const metadata: Metadata = {
  title: { absolute: "三角洲改枪台" },
  description: "烽火地带改枪码台 · 自动分类归档",
  applicationName: "三角洲改枪台",
  appleWebApp: { capable: true, title: "三角洲改枪台" },
};

export default function DeltaGunPage() {
  return (
    <>
      <Link href="/" className="gun-exit">
        个人站
      </Link>
      <WorkbenchLoader />
    </>
  );
}
