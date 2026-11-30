import { model, Schema, type InferSchemaType } from "mongoose";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Site-relative paths ("/x", never protocol-relative "//x") or Cloudinary.
const ASSET_URL = /^(?:\/(?!\/)|https:\/\/res\.cloudinary\.com\/)/;
const EXTERNAL_URL = /^https:\/\//;

const assetUrl = { type: String, match: ASSET_URL };

// Drafts can be saved half-finished; publishing needs the full page. In an
// image sub-document `this` is the image, so ask the owning project.
function whenPublished(this: {
  state?: string;
  ownerDocument?: () => { state?: string };
}) {
  const project =
    typeof this.ownerDocument === "function" ? this.ownerDocument() : this;
  return project.state === "published";
}
type Required = boolean | typeof whenPublished;

const text = (maxlength: number, required: Required = true) => ({
  type: String,
  required,
  trim: true,
  maxlength,
});
const maxItems = (n: number) => ({
  validator: (v: unknown[]) => v.length <= n,
  message: `At most ${n} items`,
});

const mediaFields = {
  src: { ...assetUrl, required: true },
  /** Cloudinary public id, once images are uploaded through the admin. */
  publicId: String,
  alt: text(300, false),
  width: { type: Number, required: true, min: 1 },
  height: { type: Number, required: true, min: 1 },
  srcSet: {
    type: String,
    validate: {
      validator: (v: string) =>
        v
          .split(",")
          .every((c) => ASSET_URL.test(c.trim().split(/\s+/)[0] ?? "")),
      message: "srcSet entries must be site paths or Cloudinary URLs",
    },
  },
  poster: assetUrl,
};
const mediaSchema = new Schema(mediaFields, { _id: false });
const imageSchema = new Schema(
  { ...mediaFields, alt: text(300, whenPublished) },
  { _id: false },
);

const projectSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 80,
      match: SLUG,
    },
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
    state: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      required: true,
    },
    publishedAt: Date,
    seo: { _id: false, title: text(70, false), description: text(160, false) },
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

export const projection = (fields: readonly string[]) =>
  ["-_id", ...fields].join(" ");
