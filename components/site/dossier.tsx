import Link from "next/link";

export function Dossier({
  kicker,
  title,
  summary,
  backHref = "/",
  backLabel = "返回概览",
  children,
}: {
  kicker: string;
  title: string;
  summary?: string;
  backHref?: string;
  backLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <article className="site-dossier">
      <Link href={backHref} className="site-back">
        {backLabel}
      </Link>
      <p className="site-kicker">{kicker}</p>
      <h1>{title}</h1>
      {summary ? <p className="site-summary">{summary}</p> : null}
      {children}
    </article>
  );
}
