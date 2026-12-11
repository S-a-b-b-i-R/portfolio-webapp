import { Link } from "react-router";

import type { PostCard } from "~/content/types";
import { formatDay, formatDayMonth, formatShortDate } from "~/lib/dates";

/**
 * One post in a ruled list: date, title, summary, reading time and tags.
 * Used on /blog (grouped by year, so the date leaves the year out) and on
 * the home page (with the year).
 */
export function PostEntry({
  post: p,
  withYear = false,
}: {
  post: PostCard;
  withYear?: boolean;
}) {
  return (
    <article
      className={`grid gap-x-8 gap-y-2 py-8 ${withYear ? "sm:grid-cols-[7rem_minmax(0,1fr)]" : "sm:grid-cols-[5.5rem_minmax(0,1fr)]"}`}
    >
      <p className="pt-1 meta text-muted">
        <time dateTime={p.publishedAt} title={formatDay(p.publishedAt)}>
          {withYear
            ? formatShortDate(p.publishedAt)
            : formatDayMonth(p.publishedAt)}
        </time>
      </p>
      <div>
        <h3 className="font-display text-title">
          <Link
            viewTransition
            to={`/blog/${p.slug}`}
            className="hover:text-accent"
          >
            {p.title}
          </Link>
        </h3>
        <p className="mt-3 max-w-2xl text-lg leading-normal">{p.summary}</p>
        <p className="mt-4 meta text-muted">
          {[`${p.readingMinutes} min read`, ...p.tags].join(" · ")}
        </p>
      </div>
    </article>
  );
}
