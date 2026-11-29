import {
  Project,
  PUBLIC_DETAIL_FIELDS,
  PUBLIC_LIST_FIELDS,
} from "../models/project.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function listPublishedProjects() {
  return Project.find({ state: "published" })
    .sort({ featured: -1, order: 1, publishedAt: -1 })
    .select(PUBLIC_LIST_FIELDS)
    .lean();
}

export function getPublishedProject(slug: string) {
  if (!SLUG.test(slug)) return null;
  return Project.findOne({ slug, state: "published" })
    .select(PUBLIC_DETAIL_FIELDS)
    .lean();
}
