import type { Route } from "./+types/projects";
import { ProjectCard } from "~/components/project-card";
import { site } from "~/content/site";
import { listProjects } from "~/lib/api.server";

// Build time only: the list endpoint returns card fields, no case-study bodies.
export async function loader() {
  return { projects: await listProjects() };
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

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <h1 className="font-display text-[clamp(4rem,16vw,10rem)] leading-[0.9] tracking-tight">
        Projects
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-snug sm:text-2xl">
        Case studies of products I&rsquo;ve built: the problem, my role, and
        what shipped.
      </p>

      {projects.length > 0 ? (
        <ul className="mt-12 space-y-16 border-t border-rule pt-12 sm:mt-16">
          {projects.map((p, i) => (
            <ProjectCard
              key={p.slug}
              project={p}
              headingLevel="h2"
              priority={i === 0}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-12 border-t border-rule pt-12 text-muted">
          No case studies are published yet.
        </p>
      )}
    </section>
  );
}
