import { data } from "react-router";

import type { Route } from "./+types/project";
import { site } from "~/content/site";
import { getProject } from "~/lib/api.server";
import { renderMarkdown } from "~/lib/markdown.server";

// Runs at build time only: one prerendered page per published project.
export async function loader({ params }: Route.LoaderArgs) {
  const project = await getProject(params.slug);
  if (!project) throw data(null, { status: 404 });
  const { body, media, ...rest } = project;
  return { project: rest, html: renderMarkdown(body, media) };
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
  const { project, html } = loaderData;

  const facts = [
    { term: "Role", detail: project.role },
    { term: "When", detail: project.period },
    { term: "Status", detail: project.status },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <header>
        <p className="text-sm tracking-wide text-muted">Case study</p>
        <h1 className="mt-3 font-display text-[clamp(4rem,16vw,10rem)] leading-[0.9] tracking-tight">
          {project.title}
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-snug sm:text-2xl">
          {project.summary}
        </p>

        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-rule pt-8 sm:mt-12 sm:grid-cols-3 sm:gap-x-10">
          {facts.map((f) => (
            <div key={f.term}>
              <dt className="text-sm text-muted">{f.term}</dt>
              <dd className="mt-1">{f.detail}</dd>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-3">
            <dt className="text-sm text-muted">Stack</dt>
            <dd className="mt-1">{project.stack.join(" · ")}</dd>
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

      <section aria-labelledby="figures" className="mt-16">
        <h2 id="figures" className="sr-only">
          In numbers
        </h2>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-10 lg:grid-cols-4">
          {project.metrics.map((m, i) => (
            <li
              key={m.label}
              id={`figure-${i + 1}`}
              className="border-t border-ink pt-4"
            >
              <p className="font-display text-5xl leading-none sm:text-6xl">
                {m.value}
                <sup className="ml-0.5 align-super font-sans text-xs">
                  <a
                    href={`#source-${i + 1}`}
                    className="inline-block min-h-6 min-w-6 text-center leading-6 text-muted hover:text-accent"
                    aria-label={`Source ${i + 1}`}
                  >
                    {i + 1}
                  </a>
                </sup>
              </p>
              <p className="mt-3 text-muted">{m.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <div
        className="prose-case mt-8"
        dangerouslySetInnerHTML={{ __html: html }}
      />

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
            href={site.contact.href}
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
