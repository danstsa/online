import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dossier } from "@/components/site/dossier";
import { experience, findExperience } from "@/lib/site-content";

// cacheComponents requires generateStaticParams to return at least one value.
// The experience list is intentionally empty, so this id only exists to satisfy
// the build. It is not a biography entry and always 404s.
const BUILD_PLACEHOLDER_ID = "__placeholder__";

export function generateStaticParams() {
  if (experience.length === 0) return [{ id: BUILD_PLACEHOLDER_ID }];
  return experience.map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = id === BUILD_PLACEHOLDER_ID ? null : findExperience(id);
  return { title: item?.title ?? "经历" };
}

export default async function ExperienceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === BUILD_PLACEHOLDER_ID) notFound();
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
