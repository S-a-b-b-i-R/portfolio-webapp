import { Link } from "react-router";

import { LocalTime } from "~/components/local-time";
import type { PostCard, ProjectCard, SiteSettings } from "~/content/types";
import { site } from "~/content/site";
import { formatDay, formatShortDate } from "~/lib/dates";

type Props = {
  settings: SiteSettings;
  /** The project being built now (the featured one). */
  building?: ProjectCard;
  latestPost?: PostCard;
  /** Contributions in the last year, if the GitHub graph is on the page. */
  githubTotal?: number;
};

// Full-size tap targets, except with a mouse or trackpad.
const tapLink = "inline-flex min-h-11 items-center link pointer-fine:min-h-6";

/**
 * The About page's "Now" grid: what I'm building and writing, my local time,
 * status, where to reach me, GitHub and the résumé. Ruled tiles on paper,
 * with the hairlines drawn by the 1px gaps; every figure comes from the API
 * or GitHub at build time, nothing is typed in here.
 */
export function NowTiles({
  settings,
  building,
  latestPost,
  githubTotal,
}: Props) {
  const { availability } = settings;
  const resume = settings.resumeUrl;
  const github = githubTotal !== undefined;
  // The last row: contact, then GitHub and the résumé if there are any.
  // Contact fills what they leave of the row.
  const smalls = Number(github) + Number(!!resume);
  const contactSpan =
    smalls === 2
      ? "lg:col-span-2"
      : smalls === 1
        ? "lg:col-span-3"
        : "lg:col-span-4";
  const smallSpan = smalls === 1 ? "sm:col-span-2 lg:col-span-1" : "";

  return (
    <div className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
      {building && (
        <Tile label="Building" className="sm:col-span-2 lg:row-span-2">
          <p className="font-display text-title">
            <Link
              viewTransition
              to={`/projects/${building.slug}`}
              className="hover:text-accent"
            >
              {building.title}
            </Link>
          </p>
          <p className="mt-3 max-w-[40ch] text-lg leading-normal">
            {building.summary}
          </p>
          {building.status && (
            <p className="mt-auto pt-6 text-sm text-muted">{building.status}</p>
          )}
        </Tile>
      )}

      {latestPost && (
        <Tile
          label="Latest writing"
          className={building ? "sm:col-span-2" : "sm:col-span-2 lg:col-span-4"}
        >
          <p className="text-xl leading-snug font-medium">
            <Link
              viewTransition
              to={`/blog/${latestPost.slug}`}
              className="hover:text-accent"
            >
              {latestPost.title}
            </Link>
          </p>
          <p className="mt-auto pt-4 meta text-muted">
            <time
              dateTime={latestPost.publishedAt}
              title={formatDay(latestPost.publishedAt)}
            >
              {formatShortDate(latestPost.publishedAt)}
            </time>
            {` · ${latestPost.readingMinutes} min read`}
          </p>
        </Tile>
      )}

      <Tile label="Local time">
        <p className="font-display text-title">
          <LocalTime />
        </p>
        <p className="mt-auto pt-4 text-sm text-muted">
          {site.location.city}, {site.location.country}
        </p>
      </Tile>

      <Tile label="Status">
        <p className="text-lg leading-snug">
          {availability.open && availability.short
            ? availability.short
            : "Not looking right now"}
        </p>
      </Tile>

      <Tile label="Reach me" className={`sm:col-span-2 ${contactSpan}`}>
        <a
          href={`mailto:${settings.email}`}
          className={`${tapLink} self-start text-lg break-all`}
        >
          {settings.email}
        </a>
        {settings.profiles.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-x-5 pt-3 text-sm">
            {settings.profiles.map((l) => (
              <li key={l.href}>
                <a href={l.href} className={tapLink}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Tile>

      {github && (
        <Tile label="GitHub" className={smallSpan}>
          <p className="font-display text-title">
            {githubTotal.toLocaleString("en")}
          </p>
          <p className="mt-1 text-sm text-muted">
            contributions in the last year
          </p>
          <a
            href="#github"
            className={`${tapLink} mt-auto self-start pt-3 text-sm`}
          >
            See the city
          </a>
        </Tile>
      )}

      {resume && (
        <Tile label="Résumé" className={smallSpan}>
          <a href={resume} className={`${tapLink} self-start text-lg`}>
            Download the PDF
          </a>
        </Tile>
      )}
    </div>
  );
}

function Tile({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex flex-col bg-paper p-5 sm:min-h-40 sm:p-6 ${className}`}
    >
      <h3 className="mb-3 text-sm text-muted">{label}</h3>
      {children}
    </div>
  );
}
