import {
  Project,
  projection,
  PUBLIC_DETAIL_FIELDS,
  PUBLIC_LIST_FIELDS,
  type PublicProject,
  type PublicProjectListItem,
} from "../models/project.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function listPublishedProjects() {
  return Project.find({ state: "published" })
    .sort({ featured: -1, order: 1, publishedAt: -1 })
    .select(projection(PUBLIC_LIST_FIELDS))
    .lean<PublicProjectListItem[]>();
}

export function getPublishedProject(slug: string) {
  if (!SLUG.test(slug)) return null;
  return Project.findOne({ slug, state: "published" })
    .select(projection(PUBLIC_DETAIL_FIELDS))
    .lean<PublicProject>();
}
