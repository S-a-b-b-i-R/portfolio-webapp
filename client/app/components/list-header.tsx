import type { ReactNode } from "react";

/**
 * Title block of a list page (Projects, Blog). From lg the intro and the
 * count sit beside the title instead of under it, so the first item starts
 * on the first screen of a short laptop window (review F26).
 */
export function ListHeader({
  title,
  intro,
  count,
}: {
  title: string;
  intro: ReactNode;
  /** Mono count, e.g. "3 posts"; left out when there is nothing to count. */
  count?: string;
}) {
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
      <h1 className="font-display text-hero">{title}</h1>
      <div className="lg:pb-2">
        <p className="max-w-2xl text-lead">{intro}</p>
        {count && <p className="mt-4 meta text-muted">{count}</p>}
      </div>
    </div>
  );
}
