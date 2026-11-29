import type { Config } from "@react-router/dev/config";

export default {
  // Static site: public pages are prerendered at build time, everything else
  // (admin) runs client-side via the SPA fallback. See DESIGN-BRIEF.md.
  ssr: false,
  // Slice 1: static list. Becomes a function that adds project/blog slugs from
  // the API once the server exists.
  prerender: ["/", "/projects/plantflow"],
} satisfies Config;
