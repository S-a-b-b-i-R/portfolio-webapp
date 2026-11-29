// Mirrors the planned Mongoose Project model so slice 4 can seed it unchanged.

export type Media = {
  src: string;
  /** Required for covers; body media take alt text from the Markdown. */
  alt?: string;
  width: number;
  height: number;
  /** Responsive candidates, e.g. "/a-480.webp 480w, /a-944.webp 944w". */
  srcSet?: string;
  /** Still frame shown before a video plays. */
  poster?: string;
};

export type Metric = {
  value: string;
  label: string;
  /** Required: every figure on the site must say where it comes from. */
  source: string;
};

/** A project without its Markdown body (bodies live in `<slug>.md`). */
export type ProjectMeta = Omit<Project, "body">;

export type Project = {
  slug: string;
  title: string;
  summary: string;
  role: string;
  period: string;
  status: string;
  stack: string[];
  links: { label: string; href: string }[];
  featured: boolean;
  cover: Media & { alt: string };
  /** Image for project cards (home, project list). */
  thumbnail: Media & { alt: string };
  metrics: Metric[];
  /** Media referenced from `body` by `src`; supplies dimensions and posters. */
  media: Media[];
  /** Markdown. Images whose src ends in .mp4 render as videos. */
  body: string;
};
