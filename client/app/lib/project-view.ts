// What the home strip and the projects list show for a project: card fields
// plus the bits that need the full project (folder sheets, figures, a demo).
// Built at build time by lib/project-view.server.ts.
import type { FolderSheet } from "~/components/project-folder";

export type ProjectView = {
  /** "P/01": position among all published projects, featured first. */
  id: string;
  slug: string;
  title: string;
  summary: string;
  period: string;
  status: string;
  stack: string[];
  sheets: FolderSheet[];
  /** Printed on the folder, e.g. "P/01 · Case study · 4 demos". */
  contents: string;
  /** Sourced figures; each links to its source on the case study. */
  metrics: { value: string; label: string }[];
  demo?: {
    src: string;
    poster?: string;
    width: number;
    height: number;
    label: string;
  };
};
