import type { ProjectMeta } from "../types";
import { plantflow } from "./plantflow";

// Plain TS (no Vite-only imports) so the server's seed script can read it.
// Each project's Markdown body lives next to it as `<slug>.md`.
export const projectMeta: ProjectMeta[] = [plantflow];
