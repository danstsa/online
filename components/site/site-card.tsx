import Link from "next/link";

export function SiteCard({
  href,
  kicker,
  title,
  text,
  meta,
  index,
}: {
  href: string;
  kicker?: string;
  title: string;
  text: string;
  meta?: string;
  index?: string;
}) {
  return (
    <Link href={href} className="site-card">
      {index ? <span className="site-card-index">{index}</span> : null}
      {kicker ? <span className="site-kicker">{kicker}</span> : null}
      <h3>{title}</h3>
      <p>{text}</p>
      {meta ? <span className="site-meta">{meta}</span> : null}
    </Link>
  );
}

export function ProjectFeature({
  href,
  title,
  text,
  tags,
  meta,
}: {
  href: string;
  title: string;
  text: string;
  tags: string[];
  meta: string;
}) {
  return (
    <Link href={href} className="site-feature">
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      <div className="site-feature-side">
        <div className="site-pill-row">
          {tags.map((tag) => (
            <span key={tag} className="site-tag">
              {tag}
            </span>
          ))}
        </div>
        <span className="site-meta">{meta}</span>
      </div>
    </Link>
  );
}
