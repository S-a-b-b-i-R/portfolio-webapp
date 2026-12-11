// Mirrors the Mongoose Project model (server/src/models/project.ts). The local
// files in content/projects are the seed source; the site reads the API.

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
  /** Cloudinary public id, for images uploaded through the admin. */
  publicId?: string;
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

/** `GET /api/projects/:slug` (published only). */
export type PublicProject = Project & {
  publishedAt: string;
  seo?: { title?: string; description?: string };
};

/** `GET /api/projects` items: card fields only, no body. */
export type ProjectCard = Pick<
  Project,
  "slug" | "title" | "summary" | "status" | "stack" | "featured" | "thumbnail"
> & { order: number; publishedAt: string };

/** `GET /api/settings`: site-wide details, edited in the admin. */
export type SiteSettings = {
  /** Short role for the metadata strip. */
  title: string;
  /** One sentence under the name in the home hero. */
  role: string;
  /** Meta description of the home page. */
  description: string;
  availability: {
    open: boolean;
    /** Badge and metadata strip. Only set while open. */
    short?: string;
    /** Full sentence under the hero role. Only set while open. */
    text?: string;
  };
  /** Site path or https URL. */
  resumeUrl?: string;
  email: string;
  profiles: { label: string; href: string }[];
  /** Home hero layout; missing on documents saved before it existed. */
  hero?: HeroSettings;
};

/** What fills the right half of the home hero. */
/** "both": the portrait beside the name and the drawing under it. */
export type HeroVisual = "none" | "portrait" | "drawing" | "both";

export type HeroSettings = {
  visual: HeroVisual;
  /** Dots swell near a mouse pointer; portrait only. */
  lens: boolean;
  /** The name runs across the full width. */
  wideName: boolean;
  /** A card with the featured project's first sourced figure. */
  proofCard: boolean;
};

/** `GET /api/posts` items (published only), newest first. */
export type PostCard = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  /** Server-computed from the body. */
  readingMinutes: number;
  publishedAt: string;
};

/** `GET /api/posts/:slug` (published only). */
export type PublicPost = PostCard & {
  /** Markdown. */
  body: string;
  /** Media referenced from `body` by `src`; supplies sizes and posters. */
  media: Media[];
  updatedAt: string;
  seo?: { title?: string; description?: string };
};

/** `content/lighthouse.json`, written by `npm run lighthouse`. */
export type LighthouseSummary = {
  /** ISO timestamp of the run. */
  measuredAt: string;
  /** Lighthouse version that produced the reports. */
  version: string;
  /** Runs per page and device; each figure is the median run. */
  runsPerPage: number;
  /** Site measured, e.g. https://sabbir-ahmed-dev.vercel.app */
  base: string;
  runs: {
    /** Page path, e.g. "/about". */
    path: string;
    form: "mobile" | "desktop";
    /** 0–100 per category. */
    scores: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
    };
    /** Path of the full HTML report on this site. */
    report: string;
  }[];
};
