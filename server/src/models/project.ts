import { model, Schema, type InferSchemaType } from "mongoose";

const media = {
  src: { type: String, required: true },
  alt: String,
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  srcSet: String,
  poster: String,
};

const projectSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 160 },
    role: { type: String, required: true },
    period: { type: String, required: true },
    /** Shown on the page, e.g. "Early sales". Not the publish state. */
    status: { type: String, required: true },
    stack: { type: [String], default: [] },
    links: [
      {
        _id: false,
        label: { type: String, required: true },
        href: { type: String, required: true },
      },
    ],
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    cover: {
      type: new Schema(
        { ...media, alt: { type: String, required: true } },
        { _id: false },
      ),
      required: true,
    },
    thumbnail: {
      type: new Schema(
        { ...media, alt: { type: String, required: true } },
        { _id: false },
      ),
      required: true,
    },
    metrics: [
      {
        _id: false,
        value: { type: String, required: true },
        label: { type: String, required: true },
        // Every figure on the site must say where it comes from.
        source: { type: String, required: true },
      },
    ],
    media: [new Schema(media, { _id: false })],
    /** Markdown. */
    body: { type: String, required: true },
    state: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      required: true,
    },
    publishedAt: Date,
    seo: { _id: false, title: String, description: String },
  },
  { timestamps: true },
);

projectSchema.index({ state: 1, featured: -1, order: 1 });

export type ProjectDoc = InferSchemaType<typeof projectSchema>;
export const Project = model("Project", projectSchema);

// Explicit allow-lists for public responses: drafts' state, internal ids and
// timestamps never leave the API.
export const PUBLIC_LIST_FIELDS =
  "-_id slug title summary status stack featured order thumbnail publishedAt";
export const PUBLIC_DETAIL_FIELDS =
  "-_id slug title summary role period status stack links featured cover thumbnail metrics media body publishedAt seo";
