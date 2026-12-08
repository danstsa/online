import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { SiteCard } from "@/components/site/site-card";
import { projects } from "@/lib/site-content";

export const metadata: Metadata = { title: "项目" };

export default function ProjectsPage() {
  return (
    <Dossier kicker="分类" title="项目" summary="每张大卡点进去看这件东西怎么做、在哪里打开。">
      <div className="site-cards">
        {projects.map((item) => (
          <SiteCard key={item.slug} href={`/projects/${item.slug}`} kicker={item.tags.join(" · ")} title={item.name} text={item.summary} meta="查看档案" />
        ))}
      </div>
    </Dossier>
  );
}
