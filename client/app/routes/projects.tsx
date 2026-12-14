import { Link } from "react-router";

import type { Route } from "./+types/projects";
import { Arrow } from "~/components/arrow";
import { DrawRule } from "~/components/motion/draw-rule";
import { ProjectFolder } from "~/components/project-folder";
import { site } from "~/content/site";
import { listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";

// Build time only. Each project is fetched in full for its folder sheets.
export async function loader() {
  return { projects: await projectViews(await listProjects()) };
}

export function meta() {
  const title = `Projects · ${site.name}`;
  const description = `Case studies of products ${site.name} has built: the problem, his role, and what shipped.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
  ];
}

export default function Projects({ loaderData }: Route.ComponentProps) {
  const { projects } = loaderData;
  const n = projects.length;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <h1 className="font-display text-hero">Projects</h1>
      <div className="mt-12 grid items-end gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <p className="max-w-2xl text-lead">
          Case studies of products I&rsquo;ve built: the problem, my role, and
          what shipped.
        </p>
        <p className="meta text-muted">
          {n} {n === 1 ? "case study" : "case studies"}
        </p>
      </div>

      {n > 0 ? (
        <>
          <ol className="mt-14 sm:mt-20">
            {projects.map((p) => {
              const url = `/projects/${p.slug}`;
              return (
                <li key={p.slug}>
                  <DrawRule />
                  <article
                    aria-labelledby={`${p.slug}-title`}
                    className="grid items-center gap-x-16 gap-y-10 py-14 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] md:py-20"
                  >
                    <div className="mx-auto w-full max-w-sm md:max-w-none">
                      <ProjectFolder
                        slug={p.slug}
                        title={p.title}
                        sheets={p.sheets}
                        contents={p.contents}
                        sizes="(min-width: 48rem) 20rem, 80vw"
                      />
                    </div>
                    <div>
                      <p className="meta text-muted">
                        {p.id} · {p.period}
                      </p>
                      <h2
                        id={`${p.slug}-title`}
                        className="mt-3 font-display text-display"
                      >
                        <Link
                          viewTransition
                          to={url}
                          className="hover:text-accent"
                        >
                          {p.title}
                        </Link>
                      </h2>
                      <p className="mt-5 max-w-xl text-lg leading-normal">
                        {p.summary}
                      </p>
                      <p className="mt-3 max-w-xl text-muted">{p.status}</p>
                      <p className="mt-5 meta text-muted">
                        {p.stack.slice(0, 6).join(" · ")}
                      </p>
                      <Link
                        viewTransition
                        to={url}
                        className="group mt-8 inline-flex min-h-11 items-center gap-3 font-medium text-accent"
                      >
                        <span className="underline-offset-4 group-hover:underline">
                          Read the case study
                        </span>
                        <Arrow className="size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
          {/* No closing rule: the footer's rule follows (review F14). */}
        </>
      ) : (
        <p className="mt-12 border-t border-rule pt-12 text-muted">
          No case studies are published yet.
        </p>
      )}
    </section>
  );
}
