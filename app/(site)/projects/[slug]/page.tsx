import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Dossier } from "@/components/site/dossier";
import { findProject, projects } from "@/lib/site-content";

export function generateStaticParams() {
  return projects.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = findProject(slug);
  return { title: item?.name ?? "项目" };
}

export default async function ProjectDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = findProject(slug);
  if (!item) notFound();
  return (
    <Dossier kicker="项目" title={item.name} summary={item.detail} backHref="/projects" backLabel="返回项目">
      <ul className="site-list">
        {item.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <div className="site-actions">
        <Link href={item.href} className="site-btn site-btn-primary">
          打开工具
        </Link>
        <a className="site-btn" href={item.repo}>
          仓库
        </a>
      </div>
    </Dossier>
  );
}
