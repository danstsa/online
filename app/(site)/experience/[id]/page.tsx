import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Dossier } from "@/components/site/dossier";
import { experience, findExperience } from "@/lib/site-content";

const experienceParams = experience.map((item) => ({ id: item.id }));

// Cache Components rejects an empty generateStaticParams result. Omit the
// export until there is a real biography id, so the build does not publish
// a fake /experience/__placeholder__ path.
export const generateStaticParams =
  experienceParams.length > 0
    ? function generateStaticParams() {
        return experienceParams;
      }
    : undefined;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = findExperience(id);
  return { title: item?.title ?? "经历" };
}

export default function ExperienceDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <Dossier kicker="经历" title="经历" summary="正在打开这份档案。" backHref="/experience" backLabel="返回经历" />
      }
    >
      <ExperienceBody params={params} />
    </Suspense>
  );
}

async function ExperienceBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = findExperience(id);
  if (!item) notFound();
  return (
    <Dossier kicker={item.period} title={item.title} summary={item.org || item.summary} backHref="/experience" backLabel="返回经历">
      <ul className="site-list">
        {item.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </Dossier>
  );
}
