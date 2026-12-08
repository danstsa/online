import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { ProjectFeature } from "@/components/site/site-card";
import { projects } from "@/lib/site-content";

export const metadata: Metadata = { title: "游戏" };

export default function GamesPage() {
  const gun = projects.find((item) => item.slug === "delta-gun");
  return (
    <Dossier kicker="分类" title="游戏" summary="游戏是这个站的一个分类。现在可以打开的是改枪台。">
      {gun ? (
        <ProjectFeature href={gun.href} title={gun.name} text={gun.summary} tags={["工具"]} meta="进入改枪台" />
      ) : null}
    </Dossier>
  );
}
