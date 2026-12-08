import Link from "next/link";
import { experience, projects, site, strengths } from "@/lib/site-content";
import { ProjectFeature, SiteCard } from "./site-card";

function sectionNo(index: number) {
  return String(index).padStart(2, "0");
}

export function HomeView() {
  const featured = projects[0] ?? null;
  const hasExp = experience.length > 0;
  const projectsIndex = hasExp ? 3 : 2;
  const strengthsIndex = hasExp ? 4 : 3;

  return (
    <>
      <section className="site-hero">
        <div className="site-hero-grid">
          <div className="site-hero-main">
            <p className="site-index">00 // PERSONAL ARCHIVE</p>
            <h1>
              <Link href="/profile">{site.name}</Link>
            </h1>
            <p className="site-role">{site.role}</p>
            <div className="site-actions">
              <Link href="/projects" className="site-btn site-btn-primary">
                看项目
              </Link>
              {featured ? (
                <Link href={featured.href} className="site-btn">
                  打开改枪台
                </Link>
              ) : null}
            </div>
          </div>

          {featured ? (
            <aside className="site-hero-panel" aria-label="精选项目">
              <div className="site-panel-label">
                <span>精选工具</span>
                <span>{featured.tags[0] || "工具"}</span>
              </div>
              <h2 className="site-panel-title">{featured.name}</h2>
              <p className="site-panel-desc">{featured.summary}</p>
              <div className="site-preview" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="site-pill-row">
                {featured.tags.map((tag) => (
                  <span key={tag} className="site-tag">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="site-panel-foot">
                <Link href={featured.href} className="site-btn site-btn-primary">
                  进入工作台
                </Link>
                <Link href={`/projects/${featured.slug}`} className="site-back">
                  查看档案 →
                </Link>
              </div>
            </aside>
          ) : null}
        </div>
      </section>

      <section className="site-section">
        <div className="site-section-head">
          <div className="site-section-title">
            <span className="site-section-index">{sectionNo(1)}</span>
            <h2>介绍</h2>
          </div>
          <Link href="/profile">打开介绍</Link>
        </div>
        <div className="site-intro-grid">
          {site.intro.map((paragraph) => (
            <div key={paragraph} className="site-intro-card">
              <p className="site-copy">{paragraph}</p>
            </div>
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
          <div className="site-section-title">
            <span className="site-section-index">{sectionNo(projectsIndex)}</span>
            <h2>项目</h2>
          </div>
          <Link href="/projects">全部项目</Link>
        </div>
        {projects.length === 1 && featured ? (
          <ProjectFeature href={`/projects/${featured.slug}`} title={featured.name} text={featured.summary} tags={featured.tags} meta="查看档案" />
        ) : (
          <div className="site-cards">
            {projects.map((item) => (
              <SiteCard key={item.slug} href={`/projects/${item.slug}`} kicker={item.tags.join(" · ")} title={item.name} text={item.summary} meta="打开档案" />
            ))}
          </div>
        )}
      </section>

      <section className="site-section">
        <div className="site-section-head">
          <div className="site-section-title">
            <span className="site-section-index">{sectionNo(strengthsIndex)}</span>
            <h2>优势</h2>
          </div>
          <Link href="/strengths">全部优势</Link>
        </div>
        <div className="site-cards site-cards-3">
          {strengths.map((item, index) => (
            <SiteCard
              key={item.id}
              href={`/strengths#${item.id}`}
              index={sectionNo(index + 1)}
              title={item.title}
              text={item.summary}
              meta="查看"
            />
          ))}
        </div>
      </section>
    </>
  );
}
