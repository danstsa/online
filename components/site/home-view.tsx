import Link from "next/link";
import { experience, projects, site, strengths } from "@/lib/site-content";
import { SiteCard } from "./site-card";

export function HomeView() {
  return (
    <>
      <section className="site-hero">
        <p className="site-kicker">个人档案</p>
        <h1>
          <Link href="/profile">{site.name}</Link>
        </h1>
        <p className="site-role">{site.role}</p>
        <div className="site-actions">
          <Link href="/projects" className="site-btn site-btn-primary">
            看项目
          </Link>
          <Link href="/contact" className="site-btn">
            联系
          </Link>
        </div>
      </section>

      <section className="site-section">
        <div className="site-section-head">
          <h2>介绍</h2>
          <Link href="/profile">打开介绍</Link>
        </div>
        {site.intro.map((paragraph) => (
          <p key={paragraph} className="site-copy">
            {paragraph}
          </p>
        ))}
      </section>

      {experience.length ? (
        <section className="site-section">
          <div className="site-section-head">
            <h2>经历</h2>
            <Link href="/experience">全部经历</Link>
          </div>
          <div className="site-cards">
            {experience.map((item) => (
              <SiteCard key={item.id} href={`/experience/${item.id}`} kicker={item.period} title={item.title} text={item.summary} meta={item.org} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="site-section">
        <div className="site-section-head">
          <h2>项目</h2>
          <Link href="/projects">全部项目</Link>
        </div>
        <div className="site-cards">
          {projects.map((item) => (
            <SiteCard key={item.slug} href={`/projects/${item.slug}`} kicker={item.tags.join(" · ")} title={item.name} text={item.summary} meta="打开档案" />
          ))}
        </div>
      </section>

      <section className="site-section">
        <div className="site-section-head">
          <h2>优势</h2>
          <Link href="/strengths">全部优势</Link>
        </div>
        <div className="site-cards site-cards-3">
          {strengths.map((item) => (
            <SiteCard key={item.id} href={`/strengths#${item.id}`} title={item.title} text={item.summary} meta="查看" />
          ))}
        </div>
      </section>
    </>
  );
}
