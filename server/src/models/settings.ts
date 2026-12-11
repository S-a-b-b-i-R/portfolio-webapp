import { model, Schema, type InferSchemaType } from "mongoose";

import { EMAIL, maxItems, text } from "./fields.ts";

/** The one settings document. */
export const SETTINGS_ID = "site";

const HTTPS_URL = /^https:\/\/\S+$/;
// A site path ("/resume.pdf", never protocol-relative "//x") or an https URL.
const LINK = /^(?:\/(?!\/)\S*|https:\/\/\S+)$/;

// Availability text is only needed while open to work. `availability` is a
// nested path (not a sub-schema), so `this` is the settings document.
function whenOpen(this: { availability?: { open?: boolean } }) {
  return this.availability?.open === true;
}

/** What the home hero shows beside the name: nothing, the portrait, the
 * drawing, or both ("both": the drawing then sits under the name). */
export const HERO_VISUALS = ["none", "portrait", "drawing", "both"] as const;

// The mouse lens swells the portrait's dots, so it needs the portrait.
// `hero` is a nested path, so `this` is the settings document.
function lensNeedsPortrait(
  this: { hero?: { visual?: string } },
  lens: boolean,
) {
  return !lens || ["portrait", "both"].includes(this.hero?.visual ?? "");
}

const profileSchema = new Schema(
  {
    label: text(30),
    href: { ...text(300), match: HTTPS_URL },
  },
  { _id: false },
);

// Site-wide details shown on public pages (home hero, About). Saving them
// rebuilds the prerendered site. Name and location stay in the client's
// content/site.ts: they change too rarely to need the admin.
const settingsSchema = new Schema(
  {
    _id: { type: String, required: true },
    /** Short role for the metadata strip, e.g. "Full-stack engineer". */
    title: text(40),
    /** One sentence under the name in the home hero. */
    role: text(200),
    /** Meta description of the home page. */
    description: text(160),
    availability: {
      open: { type: Boolean, required: true, default: false },
      /**
       * Badge and metadata strip, e.g. "Open to roles from Jan 2027". 30 is
       * what fits on the badge's ring at its spacing.
       */
      short: { ...text(30, false), required: whenOpen },
      /** Full sentence under the hero role. */
      text: { ...text(200, false), required: whenOpen },
    },
    resumeUrl: { ...text(300, false), match: LINK },
    /** Public contact address. */
    email: { ...text(254), lowercase: true, match: EMAIL },
    profiles: { type: [profileSchema], default: [], validate: maxItems(6) },
    /**
     * Home hero layout. The defaults are the plain hero (name, badge, empty
     * right half); documents saved before this field existed read as that.
     */
    hero: {
      visual: { type: String, enum: HERO_VISUALS, default: "none" },
      /** Dots swell near a mouse pointer; portrait only. */
      lens: {
        type: Boolean,
        default: false,
        validate: {
          validator: lensNeedsPortrait,
          message: "The lens needs the portrait",
        },
      },
      /** The name runs across the full width (over the portrait, if shown). */
      wideName: { type: Boolean, default: false },
      /** A card with the featured project's sourced figure. */
      proofCard: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema>;
export const Settings = model("Settings", settingsSchema);

/** Fields the admin may set; also everything public. */
export const SETTINGS_EDITABLE_FIELDS = [
  "title",
  "role",
  "description",
  "availability",
  "resumeUrl",
  "email",
  "profiles",
  "hero",
] as const;
export const PUBLIC_SETTINGS_FIELDS = SETTINGS_EDITABLE_FIELDS;

export type PublicSettings = Pick<
  SettingsDoc,
  (typeof PUBLIC_SETTINGS_FIELDS)[number]
>;
