import { data, redirect } from "react-router";

import type { Route } from "./+types/project";
import { Figures } from "~/components/figures";
import { ReadingLine } from "~/components/motion/reading-line";
import { site } from "~/content/site";
import { getProject, getSettings } from "~/lib/api.server";
import { renderMarkdown } from "~/lib/markdown.server";
import { EMPTY_SLUG } from "~/lib/prerender";
import { contactHref } from "~/lib/settings";

// Runs at build time only: one prerendered page per published project.
export async function loader({ params }: Route.LoaderArgs) {
  if (params.slug === EMPTY_SLUG) throw redirect("/projects");
  const [project, settings] = await Promise.all([
    getProject(params.slug),
    getSettings(),
  ]);
  if (!project) throw data(null, { status: 404 });
  const { body, media, ...rest } = project;
  return {
    project: rest,
    html: renderMarkdown(body, media),
    contactHref: contactHref(settings),
  };
}

// Only prerendered slugs have data. Any other slug reaches the SPA fallback,
// where fetching its data returns HTML instead; report that as a 404.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch {
    throw data(null, { status: 404 });
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Project not found · ${site.name}` }];
  const { project } = loaderData;
  const title =
    project.seo?.title ?? `${project.title}, a case study · ${site.name}`;
  const description = project.seo?.description ?? project.summary;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: `${project.title} · ${site.name}` },
    { property: "og:description", content: description },
    { property: "og:type", content: "article" },
  ];
}

export default function ProjectPage({ loaderData }: Route.ComponentProps) {
  const { project, html, contactHref } = loaderData;

  const facts = [
    { term: "Role", detail: project.role },
    { term: "When", detail: project.period },
    { term: "Status", detail: project.status },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <header>
        <h1 className="font-display text-hero">{project.title}</h1>
        <p className="mt-8 max-w-2xl text-lead">{project.summary}</p>

        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-rule py-5 sm:mt-14 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.term}>
              <dt className="meta text-muted">{f.term}</dt>
              <dd className="mt-1.5 text-sm">{f.detail}</dd>
            </div>
          ))}
          <div className="col-span-2 lg:col-span-1">
            <dt className="meta text-muted">Stack</dt>
            <dd className="mt-1.5 text-sm">{project.stack.join(" · ")}</dd>
          </div>
        </dl>
      </header>

      <figure className="mt-14 hidden sm:block">
        <img
          src={project.cover.src}
          srcSet={project.cover.srcSet}
          // Shown from the sm breakpoint, up to the 72rem container less padding.
          sizes="(min-width: 72rem) 68rem, calc(100vw - 4rem)"
          alt={project.cover.alt}
          width={project.cover.width}
          height={project.cover.height}
          className="h-auto w-full"
          fetchPriority="high"
        />
      </figure>

      {project.metrics.length > 0 && (
        <section aria-labelledby="figures" className="mt-16 max-w-3xl">
          <h2 id="figures" className="sr-only">
            In numbers
          </h2>
          <Figures
            figures={project.metrics}
            sourceHref={(i) => `#source-${i + 1}`}
            ids
          />
        </section>
      )}

      <ReadingLine>
        <div
          className="prose-case mt-8"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </ReadingLine>

      <aside
        aria-labelledby="cta-heading"
        className="mt-20 max-w-[68ch] space-y-5 border-t border-rule pt-10"
      >
        <h2
          id="cta-heading"
          className="font-display text-4xl leading-tight sm:text-5xl"
        >
          Want to see it running?
        </h2>
        <p className="text-[1.0625rem] leading-[1.7]">
          I can walk you through the live demo or give engineers read access to
          the code.
        </p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
          <a
            href={contactHref}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink"
          >
            Get in touch
          </a>
          {project.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-accent underline underline-offset-4 hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </div>
      </aside>

      <footer className="mt-20 max-w-[68ch]">
        <section aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="font-semibold">
            Sources
          </h2>
          <ol className="mt-3 list-decimal pl-5 text-sm text-muted">
            {project.metrics.map((m, i) => (
              <li key={m.label} id={`source-${i + 1}`} className="mt-1">
                {m.value} {m.label}: {m.source}{" "}
                <a
                  href={`#figure-${i + 1}`}
                  className="underline underline-offset-2 hover:text-ink"
                  aria-label={`Back to figure ${i + 1}`}
                >
                  Back
                </a>
              </li>
            ))}
          </ol>
        </section>
      </footer>
    </article>
  );
}
