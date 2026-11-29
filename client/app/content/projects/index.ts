import type { Project } from "../types";
import { plantflow } from "./plantflow";

// Local content until the API exists (slice 4 seeds these into MongoDB).
export const projects: Project[] = [plantflow];

export function getProject(slug: string | undefined) {
  return projects.find((p) => p.slug === slug);
}
