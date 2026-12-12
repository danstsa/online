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
    <Link href={href} prefetch={false} className="site-card">
      {index ? <span className="site-card-index">{index}</span> : null}
      {kicker ? <span className="site-kicker">{kicker}</span> : null}
      <h3>{title}</h3>
      <p>{text}</p>
      {meta ? <span className="site-meta">{meta}</span> : null}
    </Link>
  );
}
