import type { Metadata } from "next";
import { Dossier } from "@/components/site/dossier";
import { contact } from "@/lib/site-content";

export const metadata: Metadata = { title: "联系" };

export default function ContactPage() {
  return (
    <Dossier kicker="分类" title="联系" summary="邮件还没公开。现在可以从站点和仓库找到我。">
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
