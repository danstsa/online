import Link from "next/link";
import { experience, projects, site, strengths } from "@/lib/site-content";
import { Reveal } from "./reveal";
import { SiteCard } from "./site-card";

function sectionNo(index: number) {
  return String(index).padStart(2, "0");
}

export function HomeView() {
  const hasExp = experience.length > 0;
  const projectsIndex = hasExp ? 3 : 2;
  const strengthsIndex = hasExp ? 4 : 3;

  return (
    <>
      <section className="site-hero">
        <p className="site-eyebrow site-rise site-rise-1">PERSONAL SITE</p>
        <h1 className="site-rise site-rise-2">
          <Link href="/profile">{site.name}</Link>
        </h1>
        <p className="site-role site-rise site-rise-3">{site.role}</p>
        <div className="site-actions site-rise site-rise-4">
          <Link href="/profile" className="site-btn site-btn-primary">
            关于我
          </Link>
          <Link href="/projects" className="site-text-link">
            查看项目 <span aria-hidden="true">›</span>
          </Link>
        </div>
      </section>

      <section className="site-section">
        <Reveal>
          <div className="site-section-head">
            <div className="site-section-title">
              <span className="site-section-index">{sectionNo(1)}</span>
              <h2>介绍</h2>
            </div>
            <Link href="/profile" className="site-text-link">
              打开介绍 <span aria-hidden="true">›</span>
            </Link>
          </div>
        </Reveal>
        <div className="site-intro-grid">
          {site.intro.map((paragraph, index) => (
            <Reveal key={paragraph} delay={index * 80}>
              <div className="site-intro-card">
                <p className="site-copy">{paragraph}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {hasExp ? (
        <section className="site-section">
          <div className="site-section-head">
            <div className="site-section-title">
              <span className="site-section-index">{sectionNo(2)}</span>
              <h2>经历</h2>
            </div>
            <Link href="/experience" className="site-text-link">
              全部经历 <span aria-hidden="true">›</span>
            </Link>
          </div>
          <div className="site-cards">
            {experience.map((item, index) => (
              <Reveal key={item.id} delay={index * 80}>
                <SiteCard href={`/experience/${item.id}`} kicker={item.period} title={item.title} text={item.summary} meta={item.org} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      <section className="site-section">
        <div className="site-section-head">
          <div className="site-section-title">
            <span className="site-section-index">{sectionNo(projectsIndex)}</span>
            <h2>项目</h2>
          </div>
          <Link href="/projects" className="site-text-link">
            全部项目 <span aria-hidden="true">›</span>
          </Link>
        </div>
        <div className="site-cards">
          {projects.map((item, index) => (
            <Reveal key={item.slug} delay={index * 80}>
              <SiteCard href={`/projects/${item.slug}`} kicker={item.tags.join(" · ")} title={item.name} text={item.summary} meta="查看档案" />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="site-section">
        <div className="site-section-head">
          <div className="site-section-title">
            <span className="site-section-index">{sectionNo(strengthsIndex)}</span>
            <h2>优势</h2>
          </div>
          <Link href="/strengths" className="site-text-link">
            全部优势 <span aria-hidden="true">›</span>
          </Link>
        </div>
        <div className="site-cards site-cards-3">
          {strengths.map((item, index) => (
            <Reveal key={item.id} delay={index * 80}>
              <SiteCard href={`/strengths#${item.id}`} index={sectionNo(index + 1)} title={item.title} text={item.summary} meta="查看" />
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
