import type { Config } from "@react-router/dev/config";

import { listPosts, listProjects } from "./app/lib/api.server";
import { detailPaths } from "./app/lib/prerender";

export default {
  // Static site: public pages are prerendered at build time, everything else
  // (admin) runs client-side via the SPA fallback. See DESIGN-BRIEF.md.
  ssr: false,
  // Every published project and post gets a page; the build fails if the
  // API is down. An empty list prerenders a placeholder (lib/prerender.ts).
  async prerender() {
    const [projects, posts] = await Promise.all([listProjects(), listPosts()]);
    return [
      "/",
      "/projects",
      ...detailPaths(
        "/projects",
        projects.map((p) => p.slug),
      ),
      "/blog",
      ...detailPaths(
        "/blog",
        posts.map((p) => p.slug),
      ),
      "/about",
      "/contact",
      "/colophon",
      "/walk",
      "/sitemap.xml",
      "/rss.xml",
      "/palette.json",
    ];
  },
} satisfies Config;
