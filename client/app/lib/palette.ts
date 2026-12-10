// Shared by the command palette and /palette.json (routes/palette-json.ts).
// The JSON is prerendered with the site and fetched only when the palette
// first opens, so pages don't carry the project and post lists.

export const PALETTE_URL = "/palette.json";

export type PaletteData = {
  projects: { slug: string; title: string }[];
  posts: { slug: string; title: string; publishedAt: string }[];
  email: string;
  resumeUrl?: string;
  profiles: { label: string; href: string }[];
};

/** Pages, in header order. Known without fetching anything. */
export const PALETTE_PAGES = [
  { to: "/", label: "Home" },
  { to: "/projects", label: "Projects" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/colophon", label: "Colophon" },
] as const;
