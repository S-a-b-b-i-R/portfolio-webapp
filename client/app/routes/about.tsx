import { Link } from "react-router";

import type { Route } from "./+types/about";
import { ContactButton, ResumeButton } from "~/components/cta";
import { ContributionGraph } from "~/components/contribution-graph";
import { InkField, PAGE_HEAD } from "~/components/ink-field";
import { DrawRule } from "~/components/motion/draw-rule";
import { ReadingLine } from "~/components/motion/reading-line";
import { NowTiles } from "~/components/now-tiles";
import { RuledSection } from "~/components/ruled-section";
import { ToolsMatrix } from "~/components/tools-matrix";
import { about, formatMonth } from "~/content/about";
import { site } from "~/content/site";
import { getSettings, listPosts, listProjects } from "~/lib/api.server";
import { getContributions, githubLogin } from "~/lib/github.server";
import { roleInSentence } from "~/lib/settings";

// Build time only. The graph is null if GitHub can't be reached.
export async function loader() {
  const [settings, projects, posts] = await Promise.all([
    getSettings(),
    listProjects(),
    listPosts(),
  ]);
  const github = await getContributions(githubLogin(settings.profiles));
  return {
    settings,
    github,
    // Featured first; the newest post first.
    building: projects.find((p) => p.featured) ?? projects[0],
    latestPost: posts[0],
  };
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

const prose = "max-w-[58ch] text-[1.0625rem] leading-[1.7]";

export default function About({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData;
  const { availability } = settings;
  const { experience, education, ownProject } = about;
  const open = availability.open && !!availability.text;

  // Section numbers follow the sections actually shown (GitHub may be out).
  const sections = [
    "now",
    "experience",
    "tools",
    loaderData.github && "github",
    "education",
    "publications",
    "work-with-me",
  ].filter(Boolean);
  const num = (id: string) => sections.indexOf(id) + 1;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <InkField soft className={PAGE_HEAD}>
        <h1 className="font-display text-hero">About</h1>
      </InkField>

      <div className="mt-12">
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
                  <Link viewTransition to={ownProject.href} className="link">
                    {ownProject.label}
                  </Link>
                  {ownProject.after}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <RuledSection id="now" n={num("now")} title="Now">
        <NowTiles
          settings={settings}
          building={loaderData.building}
          latestPost={loaderData.latestPost}
          githubTotal={loaderData.github?.total}
        />
      </RuledSection>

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

      <RuledSection id="tools" n={num("tools")} title="Tools by year">
        <ToolsMatrix years={about.tools.years} rows={about.tools.rows} />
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
                <div className="max-w-[58ch]">
                  <h3 className="text-lg leading-snug">
                    <a href={`https://doi.org/${p.doi}`} className="link">
                      {p.title}
                    </a>
                  </h3>
                  <p className="mt-1 text-base text-muted sm:text-sm">
                    {p.venue}
                  </p>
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
          <ContactButton />
          {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
        </div>
      </RuledSection>
    </div>
  );
}
