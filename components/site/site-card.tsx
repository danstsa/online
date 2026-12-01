import Link from "next/link";

export function SiteCard({
  href,
  kicker,
  title,
  text,
  meta,
}: {
  href: string;
  kicker?: string;
  title: string;
  text: string;
  meta?: string;
}) {
  return (
    <Link href={href} className="site-card">
      {kicker ? <span className="site-kicker">{kicker}</span> : null}
      <h3>{title}</h3>
      <p>{text}</p>
      {meta ? <span className="site-meta">{meta}</span> : null}
    </Link>
  );
}
