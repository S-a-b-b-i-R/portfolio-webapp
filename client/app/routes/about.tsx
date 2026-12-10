import { Link } from "react-router";

import type { Route } from "./+types/about";
import { ContributionGraph } from "~/components/contribution-graph";
import { DrawRule } from "~/components/motion/draw-rule";
import { ReadingLine } from "~/components/motion/reading-line";
import { RuledSection } from "~/components/ruled-section";
import { about, formatMonth } from "~/content/about";
import { site } from "~/content/site";
import { getSettings } from "~/lib/api.server";
import { getContributions, githubLogin } from "~/lib/github.server";
import { roleInSentence } from "~/lib/settings";

// Build time only. The graph is null if GitHub can't be reached.
export async function loader() {
  const settings = await getSettings();
  const github = await getContributions(githubLogin(settings.profiles));
  return { settings, github };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const title = `About · ${site.name}`;
  const description = `${site.name}, ${roleInSentence(loaderData.settings)} in ${site.location.city}: experience, education and publications.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "profile" },
  ];
}

const prose = "max-w-[68ch] text-[1.0625rem] leading-[1.7]";
// Full-size tap targets, except with a mouse or trackpad.
const tapLink =
  "inline-flex min-h-11 items-center underline hover:text-accent pointer-fine:min-h-0";

export default function About({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData;
  const { availability } = settings;
  const { experience, education, ownProject } = about;
  const open = availability.open && !!availability.text;

  const elsewhere = [
    ...settings.profiles,
    ...(settings.resumeUrl
      ? [{ label: "Resume (PDF)", href: settings.resumeUrl }]
      : []),
  ];

  const details = [
    {
      term: "Based in",
      detail: `${site.location.city}, ${site.location.country}`,
    },
    {
      term: "Status",
      detail:
        availability.open && availability.short
          ? availability.short
          : "Not looking right now",
    },
    {
      term: "Email",
      detail: (
        <a href={`mailto:${settings.email}`} className={`${tapLink} break-all`}>
          {settings.email}
        </a>
      ),
    },
    elsewhere.length > 0 && {
      term: "Elsewhere",
      detail: (
        <ul className="flex flex-wrap gap-x-5">
          {elsewhere.map((l) => (
            <li key={l.href}>
              <a href={l.href} className={tapLink}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      ),
    },
  ].filter((d) => !!d);

  // Section numbers follow the sections actually shown (GitHub may be out).
  const sections = [
    "experience",
    loaderData.github && "github",
    "education",
    "publications",
    "work-with-me",
  ].filter(Boolean);
  const num = (id: string) => sections.indexOf(id) + 1;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <h1 className="font-display text-hero">About</h1>

      <div className="mt-8 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <p className="max-w-2xl text-lead">{about.lead}</p>
          {about.bio.map((p, i) => (
            <div key={p.slice(0, 24)}>
              <p className={`mt-6 ${prose}`}>{p}</p>
              {/* Right after the employer's platform, so the two aren't
                  mistaken for each other. */}
              {i === 0 && (
                <p className={`mt-6 ${prose}`}>
                  {ownProject.before}
                  <Link
                    to={ownProject.href}
                    className="underline hover:text-accent"
                  >
                    {ownProject.label}
                  </Link>
                  {ownProject.after}
                </p>
              )}
            </div>
          ))}
        </div>
        <dl className="grid content-start gap-x-6 gap-y-5 self-start border-y border-rule py-5 sm:grid-cols-2 lg:grid-cols-1">
          {details.map((d) => (
            <div key={d.term}>
              <dt className="meta text-muted">{d.term}</dt>
              <dd className="mt-1.5 text-sm">{d.detail}</dd>
            </div>
          ))}
        </dl>
      </div>

      <RuledSection id="experience" n={num("experience")} title="Experience">
        <h3 className="font-display text-title">{experience.org}</h3>
        <p className="mt-2 text-muted">
          {experience.team}, {experience.place}
        </p>
        {/* The margin keeps the line and its dots inside the page padding. */}
        <ReadingLine markers="[data-marker]" className="mt-10 ml-4 sm:ml-6">
          <ol className="space-y-12">
            {experience.roles.map((r) => (
              <li key={r.start} data-marker className="group relative">
                {/* Centred on the 1px line (-12px / -20px) and on the date
                    line; lights up as the reading line reaches it. */}
                <span
                  aria-hidden="true"
                  className="absolute top-[5.5px] left-[-11.5px] size-[7px] -translate-x-1/2 rounded-full bg-paper ring-1 ring-muted transition-colors duration-400 group-data-passed:bg-accent group-data-passed:ring-accent sm:left-[-19.5px]"
                />
                <p className="meta text-muted">
                  <time dateTime={r.start}>{formatMonth(r.start)}</time>
                  {" – "}
                  {r.end ? (
                    <time dateTime={r.end}>{formatMonth(r.end)}</time>
                  ) : (
                    "now"
                  )}
                </p>
                <h4 className="mt-2 text-xl font-medium">{r.title}</h4>
                <p className={`mt-3 ${prose}`}>{r.summary}</p>
              </li>
            ))}
          </ol>
        </ReadingLine>
      </RuledSection>

      {loaderData.github && (
        <RuledSection id="github" n={num("github")} title="On GitHub">
          {/* Full section width, centred on the page, not in the indent. */}
          <div className="lg:-ml-48">
            <ContributionGraph data={loaderData.github} />
          </div>
        </RuledSection>
      )}

      <RuledSection id="education" n={num("education")} title="Education">
        <p className="font-display text-title text-muted">
          <time dateTime={education.start}>{education.start.slice(0, 4)}</time>–
          <time dateTime={education.end}>{education.end.slice(0, 4)}</time>
        </p>
        <h3 className="mt-6 text-xl font-medium">{education.degree}</h3>
        <p className="mt-1 text-muted">{education.school}</p>
        <p className={`mt-4 ${prose}`}>{education.honours}</p>
      </RuledSection>

      <RuledSection
        id="publications"
        n={num("publications")}
        title="Publications"
      >
        <ol>
          {about.publications.map((p, i) => (
            <li key={p.doi}>
              {i > 0 && <DrawRule />}
              <article className="grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[4rem_minmax(0,1fr)]">
                <p className="pt-1 meta text-muted">{p.year}</p>
                <div className="max-w-[68ch]">
                  <h3 className="text-lg leading-snug">
                    <a
                      href={`https://doi.org/${p.doi}`}
                      className="underline decoration-muted underline-offset-4 hover:text-accent hover:decoration-current"
                    >
                      {p.title}
                    </a>
                  </h3>
                  <p className="mt-1 text-sm text-muted">{p.venue}</p>
                  <p className="mt-1 meta break-all text-muted normal-case">
                    doi:{p.doi}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </RuledSection>

      <RuledSection
        id="work-with-me"
        n={num("work-with-me")}
        title="Work with me"
      >
        <p className={prose}>
          {open
            ? availability.text
            : "I'm not looking for a new role right now, but I'm happy to talk about a project or an idea."}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink"
          >
            Get in touch
          </Link>
          {settings.resumeUrl && (
            <a
              href={settings.resumeUrl}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper"
            >
              Resume
              <span className="meta opacity-70">PDF</span>
            </a>
          )}
        </div>
      </RuledSection>
    </div>
  );
}
