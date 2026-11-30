import { model, Schema, type InferSchemaType } from "mongoose";

import {
  maxItems,
  mediaSchema,
  seoField,
  slugField,
  stateField,
  text,
  whenPublished,
} from "./fields.ts";

/** Average adult reading speed for non-fiction, words per minute. */
const WORDS_PER_MINUTE = 230;

const postSchema = new Schema(
  {
    slug: slugField,
    title: text(120),
    /** One or two sentences, shown in the post list and as the lead. */
    summary: text(240, whenPublished),
    tags: {
      type: [{ ...text(30), lowercase: true }],
      default: [],
      validate: maxItems(6),
    },
    /** Images and videos used in the body (sizes and posters by src). */
    media: { type: [mediaSchema], validate: maxItems(30) },
    /** Markdown. */
    body: { type: String, required: whenPublished, maxlength: 100_000 },
    /** Server-computed from the body. */
    readingMinutes: { type: Number, default: 1, min: 1 },
    state: stateField,
    publishedAt: Date,
    seo: seoField,
  },
  { timestamps: true },
);

// Matches the public list query: published, newest first.
postSchema.index({ state: 1, publishedAt: -1 });

postSchema.pre("validate", function () {
  // Publishing stamps the first publish date; unpublishing keeps it.
  if (this.state === "published") this.publishedAt ??= new Date();
  // Prose words only: code blocks, image/link targets and markup don't count.
  const prose = (this.body ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ");
  const words = prose.split(/\s+/).filter(Boolean).length;
  this.readingMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
});

export type PostDoc = InferSchemaType<typeof postSchema>;
export const Post = model("Post", postSchema);

// Explicit allow-lists for public responses (see models/project.ts).
export const PUBLIC_POST_LIST_FIELDS = [
  "slug",
  "title",
  "summary",
  "tags",
  "readingMinutes",
  "publishedAt",
] as const;
export const PUBLIC_POST_FIELDS = [
  ...PUBLIC_POST_LIST_FIELDS,
  "media",
  "body",
  "updatedAt",
  "seo",
] as const;

export type PublicPostListItem = Pick<
  PostDoc,
  (typeof PUBLIC_POST_LIST_FIELDS)[number]
>;
export type PublicPost = Pick<PostDoc, (typeof PUBLIC_POST_FIELDS)[number]>;

/** Fields the admin may set. Dates and reading time are server-owned. */
export const POST_EDITABLE_FIELDS = [
  "slug",
  "title",
  "summary",
  "tags",
  "media",
  "body",
  "state",
  "seo",
] as const;
