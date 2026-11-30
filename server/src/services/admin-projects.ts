import {
  isValidObjectId,
  mongo,
  trusted,
  Error as MongooseError,
} from "mongoose";

import {
  cloudinaryConfigured,
  deleteAssets,
  resourceType,
  signUpload,
} from "../lib/cloudinary.ts";

import { EDITABLE_FIELDS, Project } from "../models/project.ts";
import { requestDeploy } from "./deploy.ts";

/**
 * Schedules a site rebuild for a change to public pages. Returns when it's
 * due (null: no hook configured). Never fails the save that caused it.
 */
async function rebuildSite() {
  try {
    return await requestDeploy();
  } catch (err) {
    console.warn("Could not schedule a site rebuild:", err);
    return null;
  }
}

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

const notFound = () => new InputError(404, "Project not found");

// Only allow-listed fields from the request body; unknown keys, _id,
// publishedAt and timestamps are dropped. null means "clear this field" and
// becomes undefined, which Mongoose saves as $unset (no nulls in the data).
function pickEditable(input: unknown) {
  const body = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE_FIELDS) {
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

async function saveOrThrow(doc: InstanceType<typeof Project>) {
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
      throw new InputError(409, "Slug already in use", {
        slug: "Another project already uses this slug",
      });
    }
    throw err;
  }
}

/** Every project, drafts included, newest edit first. */
export function listAllProjects() {
  return Project.find()
    .sort({ updatedAt: -1 })
    .select("slug title state featured order publishedAt updatedAt")
    .lean();
}

export async function getProjectById(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const project = await Project.findById(id).lean();
  if (!project) throw notFound();
  return project;
}

/** New projects start as drafts. */
export async function createProject(input: unknown) {
  const doc = new Project({ ...pickEditable(input), state: "draft" });
  await saveOrThrow(doc);
  return doc.toObject();
}

export async function updateProject(id: string, input: unknown) {
  if (!isValidObjectId(id)) throw notFound();
  const doc = await Project.findById(id);
  if (!doc) throw notFound();
  const wasPublished = doc.state === "published";
  // Whole-document save (not findByIdAndUpdate) so validators that depend on
  // other fields, like "required when published", see the full document.
  doc.set(pickEditable(input));
  await saveOrThrow(doc);
  // Publish, unpublish, or an edit to a live page: the public site changes.
  const affectsSite = wasPublished || doc.state === "published";
  const rebuildAt = affectsSite ? await rebuildSite() : null;
  return { project: doc.toObject(), rebuildAt };
}

type MediaLike = { src?: string | null; publicId?: string | null } | null;

/** Uploaded (Cloudinary) assets a project references. */
function uploadedAssets(p: {
  cover?: MediaLike;
  thumbnail?: MediaLike;
  media?: MediaLike[];
}) {
  const seen = new Map<string, "image" | "video">();
  for (const m of [p.cover, p.thumbnail, ...(p.media ?? [])]) {
    if (m?.publicId && m.src) seen.set(m.publicId, resourceType(m.src));
  }
  return [...seen].map(([publicId, type]) => ({ publicId, type }));
}

/**
 * Deletes the project, then (best effort) its uploaded files that no other
 * project uses. A failed asset delete is logged, never blocks the delete.
 */
export async function deleteProject(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const project = await Project.findById(id).lean();
  if (!project) throw notFound();
  await Project.deleteOne({ _id: id });
  const rebuildAt = project.state === "published" ? await rebuildSite() : null;

  await deleteUploads(project);
  return { rebuildAt };
}

async function deleteUploads(project: Parameters<typeof uploadedAssets>[0]) {
  const assets = uploadedAssets(project);
  if (!assets.length || !cloudinaryConfigured()) return;
  const ids = assets.map((a) => a.publicId);
  const inUse = trusted({ $in: ids });
  const shared = await Project.find({
    $or: [
      { "cover.publicId": inUse },
      { "thumbnail.publicId": inUse },
      { "media.publicId": inUse },
    ],
  }).lean();
  const keep = new Set(
    shared.flatMap((p) => uploadedAssets(p)).map((a) => a.publicId),
  );
  try {
    const failed = await deleteAssets(
      assets.filter((a) => !keep.has(a.publicId)),
    );
    if (failed.length) {
      console.warn(
        `Cloudinary kept ${failed.length} asset(s) of a deleted project`,
      );
    }
  } catch (err) {
    console.warn("Cloudinary asset cleanup failed:", err);
  }
}

/** Upload parameters for one file, filed under the project's folder. */
export async function signProjectUpload(id: string) {
  if (!cloudinaryConfigured()) {
    throw new InputError(
      400,
      "Uploads aren't set up (Cloudinary keys missing)",
    );
  }
  if (!isValidObjectId(id) || !(await Project.exists({ _id: id }))) {
    throw notFound();
  }
  return signUpload(`portfolio/projects/${id}`);
}
