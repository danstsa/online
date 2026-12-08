import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { strengths } from "@/lib/site-content";

export const metadata: Metadata = { title: "优势" };

export default function StrengthsPage() {
  return (
    <Dossier kicker="分类" title="优势" summary="这些是这个站和改枪台上已经做成的事。">
      <div className="site-stack">
        {strengths.map((item, index) => (
          <section key={item.id} id={item.id} className="site-block">
            <span className="site-block-index">{String(index + 1).padStart(2, "0")}</span>
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
            <ul className="site-list">
              {item.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dossier>
  );
}
