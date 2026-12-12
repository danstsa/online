import type { MetadataRoute } from "next";
import { experience, projects } from "@/lib/site-content";

const BASE_URL = "https://danstsa.top";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["/", "/profile", "/tools", "/projects", "/strengths", "/contact", "/games/delta"];
  const projectRoutes = projects.map((item) => `/projects/${item.slug}`);
  const expRoutes = experience.length ? ["/experience"] : [];
  const lastModified = new Date();

  return [...staticRoutes, ...projectRoutes, ...expRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/games/delta" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : route === "/games/delta" || route === "/tools" ? 0.9 : 0.7,
  }));
}
