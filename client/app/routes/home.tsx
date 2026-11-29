import { Link } from "react-router";

import type { Route } from "./+types/home";
import { projects } from "~/content/projects";
import { site } from "~/content/site";

// Build time only: pick the card fields so no case-study body ships here.
export async function loader() {
  const featured = projects
    .filter((p) => p.featured)
    .map(({ slug, title, summary, status, stack, thumbnail }) => ({
      slug,
      title,
      summary,
      status,
      stack: stack.slice(0, 4),
      thumbnail,
    }));
  return { featured };
}

export function meta() {
  const description = `${site.name}: ${site.role} ${site.availability.open ? site.availability.text : ""}`;
  return [
    { title: `${site.name}, full-stack engineer` },
    { name: "description", content: description.trim() },
    { property: "og:title", content: site.name },
    { property: "og:description", content: site.role },
    { property: "og:type", content: "website" },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featured } = loaderData;
  const [first, last] = site.name.split(" ");

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-8 sm:pt-24 sm:pb-28">
        <h1 className="font-display text-[clamp(4.5rem,24vw,14rem)] leading-[0.85] tracking-tight">
          <span className="block">{first}</span>{" "}
          <span className="block">{last}</span>
        </h1>

        <p className="mt-10 max-w-2xl text-xl leading-snug sm:text-2xl">
          {site.role}
        </p>

        {site.availability.open && (
          <p className="mt-6 flex max-w-2xl items-baseline gap-3 text-muted">
            <span
              aria-hidden="true"
              className="relative top-[-0.1em] inline-block size-2 shrink-0 rounded-full bg-accent"
            />
            {site.availability.text}
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink"
          >
            Get in touch
          </Link>
          <a
            href={site.resume.href}
            className="inline-flex min-h-11 items-center rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper"
          >
            Resume
            <span className="ml-2 text-sm font-normal opacity-70">
              PDF, {site.resume.size}
            </span>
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
          <h2
            id="work-heading"
            className="border-t border-rule pt-6 text-sm text-muted"
          >
            Selected work
          </h2>

          <ul className="mt-8 space-y-16">
            {featured.map((p) => (
              <li
                key={p.slug}
                className="group relative grid items-center gap-8 rounded-lg outline-offset-8 outline-accent has-[a:focus-visible]:outline-2 md:grid-cols-[3fr_2fr] md:gap-12"
              >
                <img
                  src={p.thumbnail.src}
                  alt={p.thumbnail.alt}
                  width={p.thumbnail.width}
                  height={p.thumbnail.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-lg border border-rule transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1"
                />
                <div>
                  <p className="text-sm text-muted">Case study</p>
                  <h3 className="mt-2 font-display text-5xl leading-none sm:text-6xl">
                    <Link
                      to={`/projects/${p.slug}`}
                      className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-4 text-lg leading-snug">{p.summary}</p>
                  <p className="mt-4 text-sm text-muted">
                    {p.stack.join(" · ")}
                  </p>
                  <p className="mt-6 font-medium text-accent underline-offset-4 group-hover:underline">
                    Read the case study
                    <span aria-hidden="true"> →</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
