import type { Config } from "@react-router/dev/config";

import { listProjects } from "./app/lib/api.server";

export default {
  // Static site: public pages are prerendered at build time, everything else
  // (admin) runs client-side via the SPA fallback. See DESIGN-BRIEF.md.
  ssr: false,
  // Every published project gets a page; the build fails if the API is down.
  async prerender() {
    const projects = await listProjects();
    return ["/", "/projects", ...projects.map((p) => `/projects/${p.slug}`)];
  },
} satisfies Config;
