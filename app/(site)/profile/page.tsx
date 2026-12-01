import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { contact, site } from "@/lib/site-content";

export const metadata: Metadata = { title: "介绍" };

export default function ProfilePage() {
  return (
    <Dossier kicker="个人介绍" title={site.name} summary={site.role}>
      {site.intro.map((paragraph) => (
        <p key={paragraph} className="site-copy">
          {paragraph}
        </p>
      ))}
      <div className="site-links">
        {contact.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
            <span>{item.value}</span>
          </a>
        ))}
      </div>
    </Dossier>
  );
}
