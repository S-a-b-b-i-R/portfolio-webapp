import { Link } from "react-router";

import type { ProjectCard as Card } from "~/content/types";

type Props = {
  project: Card;
  /** h3 under a section heading (home), h2 directly under the page h1. */
  headingLevel: "h2" | "h3";
  /** The first card is the largest paint on phones: load it eagerly. */
  priority?: boolean;
};

export function ProjectCard({ project: p, headingLevel, priority }: Props) {
  const Heading = headingLevel;

  return (
    <li className="group relative grid items-center gap-8 rounded-lg outline-offset-8 outline-accent has-[a:focus-visible]:outline-2 md:grid-cols-[3fr_2fr] md:gap-12">
      <img
        src={p.thumbnail.src}
        srcSet={p.thumbnail.srcSet}
        sizes="(min-width: 768px) 60vw, 100vw"
        alt={p.thumbnail.alt}
        width={p.thumbnail.width}
        height={p.thumbnail.height}
        loading={priority ? undefined : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="h-auto w-full rounded-lg border border-rule transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1"
      />
      <div>
        <p className="text-sm text-muted">Case study</p>
        <Heading className="mt-2 font-display text-5xl leading-none sm:text-6xl">
          <Link
            to={`/projects/${p.slug}`}
            aria-describedby={`${p.slug}-summary`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {p.title}
          </Link>
        </Heading>
        <p id={`${p.slug}-summary`} className="mt-4 text-lg leading-snug">
          {p.summary}
        </p>
        <p className="mt-4 text-sm text-muted">
          {p.stack.slice(0, 4).join(" · ")}
        </p>
        <p
          aria-hidden="true"
          className="mt-6 font-medium text-accent underline-offset-4 group-hover:underline"
        >
          Read the case study →
        </p>
      </div>
    </li>
  );
}
