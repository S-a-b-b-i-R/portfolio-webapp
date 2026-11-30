import { isValidObjectId } from "mongoose";

import { cloudinaryConfigured, signUpload } from "../lib/cloudinary.ts";
import { Post, POST_EDITABLE_FIELDS } from "../models/post.ts";
import {
  deleteUnusedUploads,
  InputError,
  pickFields,
  rebuildSite,
  saveOrThrow,
} from "./admin-common.ts";

const notFound = () => new InputError(404, "Post not found");
const SLUG_TAKEN = "Another post already uses this slug";

/** Every post, drafts included, newest edit first. */
export function listAllPosts() {
  return Post.find()
    .sort({ updatedAt: -1 })
    .select("slug title state publishedAt updatedAt")
    .lean();
}

export async function getPostById(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const post = await Post.findById(id).lean();
  if (!post) throw notFound();
  return post;
}

/** New posts start as drafts. */
export async function createPost(input: unknown) {
  const doc = new Post({
    ...pickFields(input, POST_EDITABLE_FIELDS),
    state: "draft",
  });
  await saveOrThrow(doc, SLUG_TAKEN);
  return doc.toObject();
}

export async function updatePost(id: string, input: unknown) {
  if (!isValidObjectId(id)) throw notFound();
  const doc = await Post.findById(id);
  if (!doc) throw notFound();
  const wasPublished = doc.state === "published";
  // Whole-document save so "required when published" sees every field.
  doc.set(pickFields(input, POST_EDITABLE_FIELDS));
  await saveOrThrow(doc, SLUG_TAKEN);
  // Publish, unpublish, or an edit to a live post: the public site changes.
  const affectsSite = wasPublished || doc.state === "published";
  const rebuildAt = affectsSite ? await rebuildSite() : null;
  return { post: doc.toObject(), rebuildAt };
}

/** Deletes the post, then (best effort) uploads nothing else uses. */
export async function deletePost(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const post = await Post.findById(id).lean();
  if (!post) throw notFound();
  await Post.deleteOne({ _id: id });
  const rebuildAt = post.state === "published" ? await rebuildSite() : null;
  await deleteUnusedUploads(post, "post");
  return { rebuildAt };
}

/** Upload parameters for one file, filed under the post's folder. */
export async function signPostUpload(id: string) {
  if (!cloudinaryConfigured()) {
    throw new InputError(
      400,
      "Uploads aren't set up (Cloudinary keys missing)",
    );
  }
  if (!isValidObjectId(id) || !(await Post.exists({ _id: id }))) {
    throw notFound();
  }
  return signUpload(`portfolio/posts/${id}`);
}
