// Field definitions shared by the content models (projects, posts).
import { Schema } from "mongoose";

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Loose on purpose (one @, a dot in the domain, no spaces): the browser's
// type="email" check is the friendlier gate.
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Site-relative paths ("/x", never protocol-relative "//x") or Cloudinary.
export const ASSET_URL = /^(?:\/(?!\/)|https:\/\/res\.cloudinary\.com\/)/;

const assetUrl = { type: String, match: ASSET_URL };

// Drafts can be saved half-finished; publishing needs the full page. In a
// sub-document `this` is the sub-document, so ask the owning document.
export function whenPublished(this: {
  state?: string;
  ownerDocument?: () => { state?: string };
}) {
  const doc =
    typeof this.ownerDocument === "function" ? this.ownerDocument() : this;
  return doc.state === "published";
}
type Required = boolean | typeof whenPublished;

export const text = (maxlength: number, required: Required = true) => ({
  type: String,
  required,
  trim: true,
  maxlength,
});

export const maxItems = (n: number) => ({
  validator: (v: unknown[]) => v.length <= n,
  message: `At most ${n} items`,
});

export const slugField = {
  type: String,
  required: true,
  unique: true,
  lowercase: true,
  trim: true,
  maxlength: 80,
  match: SLUG,
};

export const stateField = {
  type: String,
  enum: ["draft", "published"],
  default: "draft",
  required: true,
};

export const seoField = {
  _id: false,
  title: text(70, false),
  description: text(160, false),
};

export const mediaFields = {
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
export const mediaSchema = new Schema(mediaFields, { _id: false });

/** Public responses drop _id and everything not allow-listed. */
export const projection = (fields: readonly string[]) =>
  ["-_id", ...fields].join(" ");
