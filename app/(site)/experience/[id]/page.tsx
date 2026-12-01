import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dossier } from "@/components/site/dossier";
import { experience, findExperience } from "@/lib/site-content";

export function generateStaticParams() {
  return experience.map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = findExperience(id);
  return { title: item?.title ?? "经历" };
}

export default async function ExperienceDetail({ params }: { params: Promise<{ id: string }> }) {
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
