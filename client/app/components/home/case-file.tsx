import { useRef, useState } from "react";
import { Link } from "react-router";

import { Arrow } from "~/components/arrow";
import { AutoplayVideo } from "~/components/autoplay-video";
import { ProjectFolder } from "~/components/project-folder";
import { SectionNumeral } from "~/components/section-numeral";
import type { ProjectView } from "~/lib/project-view";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

// "Selected work" while there is a single featured project: one case file
// instead of a sideways strip that would hold just one item.
//
// On wide, tall enough screens with motion allowed the scene pins while you
// scroll through it: the folder opens, then the sourced figures come in one
// by one with their numbers counting up. Native scroll drives it (scrubbed).
// Everywhere else, and in the prerendered HTML, it is the same layout,
// static, with the final numbers.

const SCENE = `(min-width: 64rem) and (min-height: 46rem) and ${MOTION_OK}`;

/** "548" → 548 and "", "3 weeks" → 3 and " weeks"; null if not a count. */
function parseCount(value: string) {
  const m = /^(\d[\d,]*)(.*)$/.exec(value);
  if (!m) return null;
  return {
    n: Number(m[1]!.replaceAll(",", "")),
    grouped: m[1]!.includes(","),
    rest: m[2]!,
  };
}

export function CaseFile({
  project: p,
  from = 0,
}: {
  project: ProjectView;
  /** First figure to show (the hero card may have shown the ones before). */
  from?: number;
}) {
  const figures = p.metrics.slice(from);
  const section = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const url = `/projects/${p.slug}`;

  useGSAP(
    () => {
      gsap.matchMedia().add(SCENE, () => {
        const q = gsap.utils.selector(section);
        const rows = q("[data-row]") as HTMLElement[];
        const counters = q("[data-count]") as HTMLElement[];
        const finals = counters.map((el) => el.textContent ?? "");
        section.current!.setAttribute("data-pinned", "");

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: scene.current,
            start: "top top",
            end: "+=140%",
            pin: true,
            scrub: 0.6,
            onUpdate: (st) => setOpen(st.progress > 0.06),
          },
        });
        // The timeline runs 0 → 1 over the pinned scroll.
        tl.fromTo(
          progress.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 1 },
          0,
        );

        rows.forEach((row, i) => {
          const at = 0.18 + i * 0.15;
          tl.from(row, { opacity: 0, y: 24, duration: 0.12 }, at);
          const el = counters[i];
          const count = el && parseCount(finals[i]!);
          // Small counts ("3 weeks") just fade in with their row: counting
          // 0, 1, 2 would show "1 weeks" on the way.
          if (!el || !count || count.n < 10) return;
          const c = { n: 0 };
          tl.to(
            c,
            {
              n: count.n,
              duration: 0.2,
              onUpdate: () => {
                const n = Math.round(c.n);
                el.textContent =
                  (count.grouped ? n.toLocaleString("en-US") : String(n)) +
                  count.rest;
              },
            },
            at,
          );
        });

        // Keyboard: a focused link inside the scene must be visible, so
        // jump to the end of the scene, where everything is shown.
        const st = tl.scrollTrigger!;
        const onFocus = () => {
          if (window.scrollY < st.end) {
            window.scrollTo({ top: st.end, behavior: "instant" });
          }
        };
        scene.current!.addEventListener("focusin", onFocus);

        return () => {
          scene.current?.removeEventListener("focusin", onFocus);
          counters.forEach((el, i) => (el.textContent = finals[i]!));
          section.current?.removeAttribute("data-pinned");
          setOpen(false);
        };
      });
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
        ref={scene}
        className="relative lg:flex lg:min-h-dvh lg:flex-col lg:justify-center"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-8 lg:py-14">
          <h2 id="work-heading" className="font-display text-display">
            <SectionNumeral n={1} />
            Selected work
          </h2>

          <article
            aria-labelledby={`${p.slug}-title`}
            className="mt-12 grid items-center gap-x-16 gap-y-14 lg:mt-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]"
          >
            <div className="mx-auto w-full max-w-sm lg:max-w-none">
              <ProjectFolder
                slug={p.slug}
                title={p.title}
                sheets={p.sheets}
                contents={p.contents}
                sizes="(min-width: 64rem) 22rem, 80vw"
                open={open}
              />
            </div>

            <div>
              <p className="meta text-muted">
                {p.id} · {p.period}
              </p>
              <h3
                id={`${p.slug}-title`}
                className="mt-3 font-display text-title"
              >
                <Link viewTransition to={url} className="hover:text-accent">
                  {p.title}
                </Link>
              </h3>
              <p className="mt-4 max-w-xl text-lg leading-normal">
                {p.summary}
              </p>

              {figures.length > 0 && (
                <ol
                  aria-label={`${p.title} in numbers`}
                  // An odd last figure spans both columns, so no cell is left empty.
                  className="mt-8 grid gap-x-8 border-t border-rule sm:grid-cols-2 sm:[&>li:last-child:nth-child(odd)]:col-span-2"
                >
                  {figures.map((m, i) => (
                    <li
                      key={m.label}
                      data-row
                      className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] items-baseline gap-x-5 border-b border-rule py-4 sm:block"
                    >
                      <p className="font-display text-title leading-none">
                        {/* The counting number is for eyes only; screen
                            readers get the final value. */}
                        <span aria-hidden="true" data-count>
                          {m.value}
                        </span>
                        <span className="sr-only">{m.value}</span>
                      </p>
                      <div className="sm:mt-2">
                        <p className="text-sm leading-snug">{m.label}</p>
                        <a
                          href={`${url}#source-${from + i + 1}`}
                          className="mt-1.5 inline-flex min-h-6 items-center meta text-muted underline hover:text-accent pointer-coarse:min-h-11"
                        >
                          Source {from + i + 1}
                        </a>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
                <Link
                  viewTransition
                  to={url}
                  className="group inline-flex min-h-11 items-center gap-3 font-medium text-accent"
                >
                  <span className="underline-offset-4 group-hover:underline">
                    Read the case study
                  </span>
                  <Arrow className="size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1" />
                </Link>
                <Link
                  viewTransition
                  to="/projects"
                  className="inline-flex min-h-11 items-center text-muted underline underline-offset-4 hover:text-ink"
                >
                  All projects
                </Link>
              </div>
            </div>
          </article>
        </div>

        {/* Scroll progress through the scene (pinned layout only). */}
        <div
          ref={progress}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 hidden h-px origin-left bg-accent group-data-pinned/work:block"
        />
      </div>

      {p.demo && (
        <figure className="mx-auto max-w-6xl px-4 pb-24 sm:px-8 lg:pt-10">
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
    </section>
  );
}
