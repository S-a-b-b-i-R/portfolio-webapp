import { useRef } from "react";
import { Link } from "react-router";

import { AutoplayVideo } from "~/components/autoplay-video";
import { Arrow } from "~/components/arrow";
import { Figures } from "~/components/figures";
import { CaseFile } from "~/components/home/case-file";
import { ProjectFolder } from "~/components/project-folder";
import { SectionNumeral } from "~/components/section-numeral";
import type { ProjectView } from "~/lib/project-view";
import { gsap, ScrollTrigger, useGSAP } from "~/lib/motion";

/** Wide, motion-allowed screens: vertical scroll drives the sideways track. */
const PINNED = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";

/** One featured project: a case-file scene; more: the sideways strip. */
export function SelectedWork({
  projects,
  inHero,
}: {
  projects: ProjectView[];
  /** Slug of the project whose first figure the hero's proof card shows;
      that figure isn't repeated here. */
  inHero?: string;
}) {
  const from = (p: ProjectView) => (p.slug === inHero ? 1 : 0);
  return projects.length === 1 ? (
    <CaseFile project={projects[0]!} from={from(projects[0]!)} />
  ) : (
    <WorkStrip projects={projects} from={from} />
  );
}

function WorkStrip({
  projects,
  from,
}: {
  projects: ProjectView[];
  from: (p: ProjectView) => number;
}) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(PINNED, () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - window.innerWidth;
        section.current!.setAttribute("data-pinned", "");

        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            pin: true,
            scrub: 0.6,
            end: () => `+=${distance()}`,
            invalidateOnRefresh: true,
          },
        });
        gsap.fromTo(
          progress.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: section.current,
              start: "top top",
              end: () => `+=${distance()}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );

        // Keyboard: focusing something off to the side scrolls the page to
        // where the track shows it.
        const onFocus = (e: FocusEvent) => {
          const st = tween.scrollTrigger!;
          const target = e.target as HTMLElement;
          const panel = target.closest<HTMLElement>("[data-panel]");
          if (!panel) return;
          const x = Math.min(
            Math.max(panel.offsetLeft - window.innerWidth * 0.08, 0),
            distance(),
          );
          const top = st.start + (x / distance()) * (st.end - st.start);
          window.scrollTo({ top, behavior: "instant" });
        };
        el.addEventListener("focusin", onFocus);

        return () => {
          el.removeEventListener("focusin", onFocus);
          section.current?.removeAttribute("data-pinned");
        };
      });
      // Fonts and lazy images change widths after first layout.
      void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    },
    { scope: section },
  );

  return (
    <section
      ref={section}
      aria-labelledby="work-heading"
      className="group/work scheme-inverse relative overflow-hidden"
    >
      <div
        ref={track}
        className="hscroll-track mx-auto flex max-w-6xl flex-col gap-24 px-4 py-24 sm:px-8"
      >
        <div data-panel className="max-w-md lg:w-[26rem]">
          <h2 id="work-heading" className="font-display text-display">
            <SectionNumeral n={1} />
            Selected work
          </h2>
          <p className="mt-6 text-lead text-muted">
            Products I&rsquo;ve built, start to finish: the problem, my role,
            and what shipped.
          </p>
        </div>

        {projects.map((p) => (
          <ProjectPanels key={p.slug} project={p} from={from(p)} />
        ))}

        <div data-panel className="lg:w-[24rem]">
          <Link
            viewTransition
            to="/projects"
            className="group inline-flex items-baseline gap-4 font-display text-title"
          >
            <span className="underline decoration-1 underline-offset-[0.2em] group-hover:text-accent">
              All projects
            </span>
            <Arrow className="size-[0.6em] transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-2" />
          </Link>
          <p className="mt-6 text-muted">
            Want the details behind any of these?{" "}
            <Link viewTransition to="/contact" className="link text-ink">
              Get in touch
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Scroll progress along the sideways track (pinned layout only). */}
      <div
        ref={progress}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 hidden h-px origin-left bg-accent group-data-pinned/work:block"
      />
    </section>
  );
}

function ProjectPanels({
  project: p,
  from,
}: {
  project: ProjectView;
  /** First figure to show (the hero card may have shown the ones before). */
  from: number;
}) {
  const url = `/projects/${p.slug}`;

  return (
    <>
      <article
        data-panel
        aria-labelledby={`${p.slug}-title`}
        className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:w-[58rem]"
      >
        <div className="mx-auto w-full max-w-[min(30rem,62dvh)]">
          <ProjectFolder
            slug={p.slug}
            projectId={p.id}
            title={p.title}
            sheets={p.sheets}
            contents={p.contents}
            sizes="(min-width: 64rem) 25rem, 80vw"
          />
        </div>
        <div>
          <p className="meta text-muted">{p.period}</p>
          <h3
            id={`${p.slug}-title`}
            style={{ viewTransitionName: `title-${p.slug}` }}
            className="mt-3 font-display text-title"
          >
            <Link viewTransition to={url} className="hover:text-accent">
              {p.title}
            </Link>
          </h3>
          <p className="mt-4 text-lg leading-normal">{p.summary}</p>
          <p className="mt-5 meta text-muted">
            {p.stack.slice(0, 5).join(" · ")}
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

      {p.metrics.length > from && (
        <section
          data-panel
          aria-label={`${p.title} in numbers`}
          className="lg:w-[38rem]"
        >
          <Figures
            figures={p.metrics.slice(from)}
            sourceHref={(i) => `${url}#source-${from + i + 1}`}
          />
        </section>
      )}

      {p.demo && (
        <figure
          data-panel
          className="lg:w-[min(52rem,calc((100dvh-10rem)*1.68))]"
        >
          <AutoplayVideo
            {...p.demo}
            className="h-auto w-full rounded-lg border border-rule bg-rule/40"
          />
          <figcaption className="mt-4 flex gap-4 text-sm text-muted">
            <span className="pt-0.5 meta">Demo</span>
            {p.demo.label}
          </figcaption>
        </figure>
      )}
    </>
  );
}
