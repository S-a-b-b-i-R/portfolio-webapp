import {
  Post,
  PUBLIC_POST_FIELDS,
  PUBLIC_POST_LIST_FIELDS,
  type PublicPost,
  type PublicPostListItem,
} from "../models/post.ts";
import { projection, SLUG } from "../models/fields.ts";

/** Published posts, newest first. */
export function listPublishedPosts() {
  return Post.find({ state: "published" })
    .sort({ publishedAt: -1 })
    .select(projection(PUBLIC_POST_LIST_FIELDS))
    .lean<PublicPostListItem[]>();
}

export function getPublishedPost(slug: string) {
  if (!SLUG.test(slug)) return null;
  return Post.findOne({ slug, state: "published" })
    .select(projection(PUBLIC_POST_FIELDS))
    .lean<PublicPost>();
}
