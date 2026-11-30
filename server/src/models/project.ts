import { model, Schema, type InferSchemaType } from "mongoose";

import {
  maxItems,
  mediaFields,
  mediaSchema,
  seoField,
  slugField,
  stateField,
  text,
  whenPublished,
} from "./fields.ts";

export { projection } from "./fields.ts";

const EXTERNAL_URL = /^https:\/\//;

const imageSchema = new Schema(
  { ...mediaFields, alt: text(300, whenPublished) },
  { _id: false },
);

const projectSchema = new Schema(
  {
    slug: slugField,
    title: text(80),
    summary: text(160, whenPublished),
    role: text(160, whenPublished),
    period: text(80, whenPublished),
    /** Shown on the page, e.g. "Early sales". Not the publish state. */
    status: text(120, whenPublished),
    stack: { type: [text(40)], default: [], validate: maxItems(20) },
    links: {
      type: [
        {
          _id: false,
          label: text(60),
          href: { type: String, required: true, match: EXTERNAL_URL },
        },
      ],
      validate: maxItems(10),
    },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    cover: { type: imageSchema, required: whenPublished },
    thumbnail: { type: imageSchema, required: whenPublished },
    metrics: {
      type: [
        {
          _id: false,
          value: text(20),
          label: text(120),
          // Every figure on the site must say where it comes from.
          source: text(300),
        },
      ],
      validate: maxItems(8),
    },
    media: { type: [mediaSchema], validate: maxItems(30) },
    /** Markdown. */
    body: { type: String, required: whenPublished, maxlength: 100_000 },
    state: stateField,
    publishedAt: Date,
    seo: seoField,
  },
  { timestamps: true },
);

// Matches the public list query: published, featured first, then order,
// then newest.
projectSchema.index({ state: 1, featured: -1, order: 1, publishedAt: -1 });

// Publishing stamps the first publish date; unpublishing keeps it.
projectSchema.pre("validate", function () {
  if (this.state === "published") this.publishedAt ??= new Date();
});

export type ProjectDoc = InferSchemaType<typeof projectSchema>;
export const Project = model("Project", projectSchema);

// Explicit allow-lists for public responses: publish state, internal ids and
// timestamps never leave the API. Types are derived so they can't drift.
export const PUBLIC_LIST_FIELDS = [
  "slug",
  "title",
  "summary",
  "status",
  "stack",
  "featured",
  "order",
  "thumbnail",
  "publishedAt",
] as const;
export const PUBLIC_DETAIL_FIELDS = [
  "slug",
  "title",
  "summary",
  "role",
  "period",
  "status",
  "stack",
  "links",
  "featured",
  "cover",
  "thumbnail",
  "metrics",
  "media",
  "body",
  "publishedAt",
  "seo",
] as const;

export type PublicProjectListItem = Pick<
  ProjectDoc,
  (typeof PUBLIC_LIST_FIELDS)[number]
>;
export type PublicProject = Pick<
  ProjectDoc,
  (typeof PUBLIC_DETAIL_FIELDS)[number]
>;

/** Fields the admin may set. Publish date and timestamps are server-owned. */
export const EDITABLE_FIELDS = [
  "slug",
  "title",
  "summary",
  "role",
  "period",
  "status",
  "stack",
  "links",
  "featured",
  "order",
  "cover",
  "thumbnail",
  "metrics",
  "media",
  "body",
  "state",
  "seo",
] as const;
