// Shared by the admin services (projects, posts, settings).
import { mongo, trusted, Error as MongooseError } from "mongoose";

import {
  cloudinaryConfigured,
  deleteAssets,
  resourceType,
} from "../lib/cloudinary.ts";
import { Post } from "../models/post.ts";
import { Project } from "../models/project.ts";
import { requestDeploy } from "./deploy.ts";

/** A 400/404/409 with per-field messages the admin form can show. */
export class InputError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/**
 * Schedules a site rebuild for a change to public pages. Returns when it's
 * due (null: no hook configured). Never fails the save that caused it.
 */
export async function rebuildSite() {
  try {
    return await requestDeploy();
  } catch (err) {
    console.warn("Could not schedule a site rebuild:", err);
    return null;
  }
}

// Only allow-listed fields from the request body; unknown keys, _id, dates
// and timestamps are dropped. null means "clear this field" and becomes
// undefined, which Mongoose saves as $unset (no nulls in the data).
export function pickFields(input: unknown, fields: readonly string[]) {
  const body = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of fields) {
    if (key in body) out[key] = body[key] ?? undefined;
  }
  return out;
}

// Mongoose's defaults read "Path `x` is required."; the form wants plain text.
function fieldMessage(
  e: MongooseError.ValidatorError | MongooseError.CastError,
) {
  if (e instanceof MongooseError.CastError) return "Invalid value";
  const p = e.properties as { maxlength?: number; min?: number };
  switch (e.kind) {
    case "required":
      return "Required";
    case "maxlength":
      return `At most ${p.maxlength} characters`;
    case "min":
      return `At least ${p.min}`;
    case "regexp":
      return "Invalid format";
    case "enum":
      return "Invalid value";
    default:
      return e.message; // custom validators carry their own message
  }
}

/**
 * Saves, turning validation and duplicate-slug errors into InputErrors.
 * slugTaken: the message for a slug another document already uses.
 */
export async function saveOrThrow(
  doc: { save(): Promise<unknown> },
  slugTaken = "Already in use",
) {
  try {
    await doc.save();
  } catch (err) {
    if (err instanceof MongooseError.ValidationError) {
      const fields = Object.fromEntries(
        Object.entries(err.errors).map(([path, e]) => [path, fieldMessage(e)]),
      );
      throw new InputError(400, "Some fields need attention", fields);
    }
    if (err instanceof mongo.MongoServerError && err.code === 11000) {
      throw new InputError(409, "Slug already in use", { slug: slugTaken });
    }
    throw err;
  }
}

type MediaLike = { src?: string | null; publicId?: string | null } | null;
type WithMedia = {
  cover?: MediaLike;
  thumbnail?: MediaLike;
  media?: MediaLike[];
};

/** Uploaded (Cloudinary) assets a project or post references. */
function uploadedAssets(doc: WithMedia) {
  const seen = new Map<string, "image" | "video">();
  for (const m of [doc.cover, doc.thumbnail, ...(doc.media ?? [])]) {
    if (m?.publicId && m.src) seen.set(m.publicId, resourceType(m.src));
  }
  return [...seen].map(([publicId, type]) => ({ publicId, type }));
}

/**
 * After a project or post is deleted: removes its uploaded files that no
 * remaining project or post uses. Best effort; failures are only logged.
 */
export async function deleteUnusedUploads(deleted: WithMedia, what: string) {
  const assets = uploadedAssets(deleted);
  if (!assets.length || !cloudinaryConfigured()) return;
  const inUse = () => trusted({ $in: assets.map((a) => a.publicId) });
  const [projects, posts] = await Promise.all([
    Project.find({
      $or: [
        { "cover.publicId": inUse() },
        { "thumbnail.publicId": inUse() },
        { "media.publicId": inUse() },
      ],
    }).lean(),
    Post.find({ "media.publicId": inUse() }).lean(),
  ]);
  const keep = new Set(
    [...projects, ...posts]
      .flatMap((d) => uploadedAssets(d as WithMedia))
      .map((a) => a.publicId),
  );
  try {
    const failed = await deleteAssets(
      assets.filter((a) => !keep.has(a.publicId)),
    );
    if (failed.length) {
      console.warn(
        `Cloudinary kept ${failed.length} asset(s) of a deleted ${what}`,
      );
    }
  } catch (err) {
    console.warn("Cloudinary asset cleanup failed:", err);
  }
}
