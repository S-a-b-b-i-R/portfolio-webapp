import type { Project } from "../types";
import { projectMeta } from "./meta";

const bodies = import.meta.glob<string>("./*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

// Local content until the API exists (slice 5 switches loaders to the API).
export const projects: Project[] = projectMeta.map((meta) => {
  const body = bodies[`./${meta.slug}.md`];
  if (!body) throw new Error(`Missing Markdown body: ${meta.slug}.md`);
  return { ...meta, body };
});

export function getProject(slug: string | undefined) {
  return projects.find((p) => p.slug === slug);
}
