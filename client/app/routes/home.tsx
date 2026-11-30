import type { Route } from "./+types/home";
import { DrawRule } from "~/components/motion/draw-rule";
import { ProjectCard } from "~/components/project-card";
import { site } from "~/content/site";
import { listProjects } from "~/lib/api.server";

// Build time only: the list endpoint returns card fields, no case-study bodies.
export async function loader() {
  const featured = (await listProjects()).filter((p) => p.featured);
  return { featured };
}

export function meta() {
  const title = `${site.name}, full-stack engineer`;
  return [
    { title },
    { name: "description", content: site.description },
    { property: "og:title", content: title },
    { property: "og:description", content: site.description },
    { property: "og:type", content: "website" },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featured } = loaderData;

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-8 sm:pt-12 sm:pb-20">
        <h1 className="font-display text-[clamp(4.5rem,22vw,10rem)] leading-[0.85] tracking-tight">
          {site.nameLines.map((line, i) => (
            <span key={line} className="block">
              {i > 0 && " "}
              {line}
            </span>
          ))}
        </h1>

        <p className="mt-8 max-w-2xl text-xl leading-snug sm:mt-10 sm:text-2xl">
          {site.role}
        </p>

        {site.availability.open && (
          <p className="mt-5 flex max-w-2xl items-baseline gap-3 text-muted">
            <span
              aria-hidden="true"
              className="relative top-[-0.1em] inline-block size-2 shrink-0 rounded-full bg-accent"
            />
            {site.availability.text}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 sm:mt-10 sm:gap-x-8">
          <a
            href={site.contact.href}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink"
          >
            Get in touch
          </a>
          <a
            href={site.resume.href}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper"
          >
            Resume
            <span className="text-xs font-normal opacity-70">PDF</span>
          </a>
          <ul className="flex gap-6">
            {site.profiles.map((p) => (
              <li key={p.href}>
                <a
                  href={p.href}
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-accent"
                >
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {featured.length > 0 && (
        <section
          aria-labelledby="work-heading"
          className="mx-auto max-w-6xl px-4 pb-24 sm:px-8"
        >
          <DrawRule />
          <h2 id="work-heading" className="pt-6 text-sm text-muted">
            Selected work
          </h2>

          <ul className="mt-8 space-y-16">
            {featured.map((p, i) => (
              <ProjectCard
                key={p.slug}
                project={p}
                headingLevel="h3"
                priority={i === 0}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
