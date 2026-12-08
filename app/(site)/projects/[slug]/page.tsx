import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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

export default function ProjectDetail({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={<Dossier kicker="项目" title="项目" summary="正在打开这份档案。" backHref="/projects" backLabel="返回项目" />}
    >
      <ProjectBody params={params} />
    </Suspense>
  );
}

async function ProjectBody({ params }: { params: Promise<{ slug: string }> }) {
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
