import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { SiteCard } from "@/components/site/site-card";
import { experience } from "@/lib/site-content";

export const metadata: Metadata = { title: "经历" };

export default function ExperiencePage() {
  return (
    <Dossier kicker="分类" title="经历" summary="每条经历点进去是一份单独的档案。">
      {experience.length ? (
        <div className="site-cards">
          {experience.map((item) => (
            <SiteCard key={item.id} href={`/experience/${item.id}`} kicker={item.period} title={item.title} text={item.summary} meta={item.org} />
          ))}
        </div>
      ) : (
        <p className="site-copy">经历还没写入。补上之后，这里和首页会一起出现。</p>
      )}
    </Dossier>
  );
}
