import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "danstsa",
    short_name: "danstsa",
    start_url: "/",
    display: "standalone",
    background_color: "#070d18",
    theme_color: "#070d18",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
