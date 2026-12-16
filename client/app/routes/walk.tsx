import type { ReactNode } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/walk";
import { Arrow } from "~/components/arrow";
import { ContactButton, ResumeButton } from "~/components/cta";
import { type Act, BusinessStory } from "~/components/story/business-story";
import { STATES } from "~/components/story/drawing";
import { site } from "~/content/site";
import { getSettings, listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";

// Prototype of design direction A (branch proto/business-walk): the home
// page tells the workflow story, problem → analysis → solution →
// automation, with PlantFlow as proof. Not linked, not in the sitemap, not
// indexed. Copy approved by the owner on 2026-12-16.
export async function loader() {
  const [settings, all] = await Promise.all([getSettings(), listProjects()]);
  const [plantflow] = await projectViews(
    all.filter((p) => p.slug === "plantflow"),
  );
  return { settings, plantflow };
}

export function meta() {
  return [
    { title: `Prototype: work that waits · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

const more =
  "group inline-flex min-h-11 items-center gap-3 font-medium text-accent";
const moreText = "underline-offset-4 group-hover:underline";
const moreArrow =
  "size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1";

function ActText({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <h2
        id={`${id}-heading`}
        className="font-display text-display leading-none"
      >
        {title}
      </h2>
      <div className="mt-8 space-y-5 text-lg leading-relaxed">{children}</div>
    </>
  );
}

/** A proof line: set apart from the act's argument by a rule. */
function Proof({ children }: { children: ReactNode }) {
  return (
    <p className="border-t border-rule pt-5 text-base leading-relaxed text-muted">
      {children}
    </p>
  );
}

export default function Walk({ loaderData }: Route.ComponentProps) {
  const { settings, plantflow: p } = loaderData;
  const [first, last] = site.nameLines;
  const url = p ? `/projects/${p.slug}` : "/projects";
  // Link each figure to its source on the case study.
  const source = (value: string) => {
    const i = p?.metrics.findIndex((m) => m.value === value) ?? -1;
    return i >= 0 ? `${url}#source-${i + 1}` : url;
  };

  const acts: Act[] = [
    {
      id: "problem",
      name: "Problem",
      state: STATES.problem,
      body: (
        <ActText id="problem" title="Work that waits.">
          <p>
            In most businesses, work still moves on paper, pushed from table to
            table, waiting for a signature. Critical details get lost on the
            way, decisions come too late, and a faster competitor gets there
            first.
          </p>
          <Proof>
            I've worked inside this. At Bashundhara Group, approvals travelled
            this way until I built the paperless system that replaced it.
          </Proof>
        </ActText>
      ),
    },
    {
      id: "analysis",
      name: "Analysis",
      state: STATES.analysis,
      body: (
        <ActText id="analysis" title="First, I map it.">
          <p>
            Before writing any code, I sit with the people who do the work and
            trace every step: who hands what to whom, where it waits, and which
            data can't be lost. Once the workflow is drawn, the bottleneck is
            usually plain to see.
          </p>
        </ActText>
      ),
    },
    {
      id: "solution",
      name: "Solution",
      state: STATES.solution,
      body: (
        <ActText id="solution" title="One system, shaped around the work.">
          <p>
            Then I design one system around that map, instead of adding another
            tool beside it. Every step sees what the last one did, every record
            has an owner, and nothing depends on a sheet of paper reaching the
            right desk.
          </p>
          <Proof>
            In PlantFlow, 61 kinds of company data each stay private to their
            own company through one shared rule.{" "}
            <a href={source("61")} className="meta link">
              Source
            </a>
          </Proof>
        </ActText>
      ),
    },
    {
      id: "automation",
      name: "Automation",
      state: STATES.automation,
      body: (
        <ActText id="automation" title="Then it runs.">
          <p>
            Orders move through on their own. Routine approvals follow rules,
            stock updates itself, and people step in only where a decision needs
            a person. The business acts on time, with the right data in front of
            it.
          </p>
          <Proof>
            PlantFlow takes a ready-mix order from the first quote to the
            invoice, backed by 548 automated tests.{" "}
            <a href={source("548")} className="meta link">
              Source
            </a>
          </Proof>
          <Link to={url} className={more}>
            <span className={moreText}>Read the case study</span>
            <Arrow className={moreArrow} />
          </Link>
        </ActText>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <BusinessStory
        acts={acts}
        hero={
          <div className="pt-10 lg:pt-0">
            <h1 className="font-display text-[clamp(4.5rem,min(16vw,22svh),12.5rem)] leading-[0.82] tracking-[-0.02em] lg:text-[clamp(5rem,min(9vw,22svh),9rem)]">
              <span className="block">{first}</span>
              <span className="block pl-[0.55em] italic">{last}</span>
            </h1>
            <p className="mt-8 max-w-md font-display text-title">
              I build the software a business runs on.{" "}
              <em className="text-accent">Scroll to watch one stop waiting.</em>
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ContactButton />
              {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
            </div>
          </div>
        }
      />

      <section
        aria-labelledby="close-heading"
        className="border-t border-rule py-24 sm:py-32"
      >
        <h2
          id="close-heading"
          className="font-display text-display leading-none"
        >
          Have work that waits?
        </h2>
        <p className="mt-8 max-w-2xl text-lg leading-relaxed">
          If you run a business, let's map your workflow and find what to
          automate first. If you're hiring, I'm open to full-time roles from 1
          January 2027, on-site in Dhaka or remote.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ContactButton />
          {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
        </div>
      </section>
    </div>
  );
}
