import { isValidObjectId } from "mongoose";

import { cloudinaryConfigured, signUpload } from "../lib/cloudinary.ts";
import { EDITABLE_FIELDS, Project } from "../models/project.ts";
import {
  deleteUnusedUploads,
  InputError,
  pickFields,
  rebuildSite,
  saveOrThrow,
} from "./admin-common.ts";

const notFound = () => new InputError(404, "Project not found");
const SLUG_TAKEN = "Another project already uses this slug";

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
  const doc = new Project({
    ...pickFields(input, EDITABLE_FIELDS),
    state: "draft",
  });
  await saveOrThrow(doc, SLUG_TAKEN);
  return doc.toObject();
}

export async function updateProject(id: string, input: unknown) {
  if (!isValidObjectId(id)) throw notFound();
  const doc = await Project.findById(id);
  if (!doc) throw notFound();
  const wasPublished = doc.state === "published";
  // Whole-document save (not findByIdAndUpdate) so validators that depend on
  // other fields, like "required when published", see the full document.
  doc.set(pickFields(input, EDITABLE_FIELDS));
  await saveOrThrow(doc, SLUG_TAKEN);
  // Publish, unpublish, or an edit to a live page: the public site changes.
  const affectsSite = wasPublished || doc.state === "published";
  const rebuildAt = affectsSite ? await rebuildSite() : null;
  return { project: doc.toObject(), rebuildAt };
}

/**
 * Deletes the project, then (best effort) its uploaded files that nothing
 * else uses. A failed asset delete is logged, never blocks the delete.
 */
export async function deleteProject(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const project = await Project.findById(id).lean();
  if (!project) throw notFound();
  await Project.deleteOne({ _id: id });
  const rebuildAt = project.state === "published" ? await rebuildSite() : null;
  await deleteUnusedUploads(project, "project");
  return { rebuildAt };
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
