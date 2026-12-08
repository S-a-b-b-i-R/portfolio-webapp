// Admin API shapes (server/src/services/admin-projects.ts). Unlike the public
// types, drafts may be missing any page field.
import type { Media, Metric } from "~/content/types";

export type ProjectState = "draft" | "published";
export type PostState = ProjectState;

export type AdminProjectRow = {
  _id: string;
  slug: string;
  title: string;
  state: ProjectState;
  featured: boolean;
  order: number;
  publishedAt?: string;
  updatedAt: string;
};

export type AdminProject = AdminProjectRow & {
  summary?: string;
  role?: string;
  period?: string;
  status?: string;
  stack: string[];
  links: { label: string; href: string }[];
  cover?: Media & { alt: string };
  thumbnail?: Media & { alt: string };
  metrics: Metric[];
  media: Media[];
  body?: string;
  seo?: { title?: string; description?: string };
};

export type AdminPostRow = {
  _id: string;
  slug: string;
  title: string;
  state: PostState;
  publishedAt?: string;
  updatedAt: string;
};

export type AdminPost = AdminPostRow & {
  summary?: string;
  tags: string[];
  media: Media[];
  body?: string;
  readingMinutes: number;
  seo?: { title?: string; description?: string };
};

/** Lowercase words joined by hyphens, as the model's slug rule requires. */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const formatDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** GET /api/admin/messages: contact form submissions, newest first. */
export type AdminMessage = {
  _id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  /** The notification email: sent, failed, skipped (no Resend) or pending. */
  emailStatus: "pending" | "sent" | "failed" | "skipped";
  emailError?: string;
  createdAt: string;
};

/** GET/POST /api/admin/deploy. */
export type DeployStatus = {
  configured: boolean;
  pending: boolean;
  dueAt: string | null;
  lastTriggeredAt: string | null;
  lastError: string | null;
};
