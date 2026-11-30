"use client";

import dynamic from "next/dynamic";

const GunWorkbench = dynamic(() => import("@/components/gun-workbench").then((mod) => mod.GunWorkbench), {
  ssr: false,
  loading: () => <div className="app" />,
});

export function WorkbenchLoader() {
  return <GunWorkbench />;
}
