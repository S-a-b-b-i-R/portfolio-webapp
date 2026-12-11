import { Link } from "react-router";

import { Arrow } from "~/components/arrow";
import type { ProjectView } from "~/lib/project-view";

/**
 * Hero option E: the featured project's first sourced figure on an index
 * card, linking to its source and to the case study. Static on purpose: the
 * case-file scene further down is where the numbers count up.
 */
export function ProofCard({
  project: p,
  compact = false,
  className = "",
}: {
  project: ProjectView & { metrics: [ProjectView["metrics"][number]] };
  /** Smaller, for pinning over the portrait (from lg up). */
  compact?: boolean;
  className?: string;
}) {
  const url = `/projects/${p.slug}`;
  const m = p.metrics[0];

  return (
    <aside
      aria-label={`${p.title} in one number`}
      className={`w-full max-w-sm border border-rule bg-paper p-5 text-ink sm:p-6 ${
        compact ? "lg:p-4" : ""
      } ${className}`}
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-3">
        <p className="meta text-muted">{p.id}</p>
        <a
          href={`${url}#source-1`}
          className="inline-flex min-h-6 items-center meta text-muted underline hover:text-accent"
        >
          Source
        </a>
      </div>
      <p
        className={`mt-4 font-display text-display ${
          compact ? "lg:mt-3 lg:text-title" : ""
        }`}
      >
        {m.value}
      </p>
      <p className="mt-2 leading-snug">
        {m.label} in {p.title}
      </p>
      <Link
        viewTransition
        to={url}
        className={`group mt-5 inline-flex min-h-11 items-center gap-3 font-medium text-accent ${
          compact ? "lg:mt-1" : ""
        }`}
      >
        <span className="underline-offset-4 group-hover:underline">
          Read the case study
        </span>
        <Arrow className="size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1" />
      </Link>
    </aside>
  );
}

/** The project the card shows: the first featured one with a figure. */
export function proofProject(projects: ProjectView[]) {
  return projects.find(
    (p): p is Parameters<typeof ProofCard>[0]["project"] =>
      p.metrics.length > 0,
  );
}
