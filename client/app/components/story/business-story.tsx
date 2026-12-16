import { type ReactNode, useRef } from "react";

import {
  STATES,
  type StoryState,
  StoryDrawing,
} from "~/components/story/drawing";
import {
  alongX,
  DESK_CENTRE,
  proj,
  ROUTE_START,
  ROUTE_Y,
  STATIONS,
} from "~/components/story/scene";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

// The home story (prototype, /walk): one business, seen four ways. Problem:
// work waits (paper piles up, orders queue at the desk). Analysis: the same
// business as a plan, steps named, the bottleneck circled. Solution: one
// system joins every step, each gets a screen. Automation: an order runs the
// whole line on its own, and the line lights up.
//
// Each act carries its own still drawing of that state: phones, reduced
// motion and no JavaScript see those. On a laptop or wider with motion
// allowed, one live drawing is pinned beside the acts instead, and scrolling
// changes its state (scrubbed, so it follows the reader both ways); the run
// in act four plays on its own when the act arrives, because a system
// running by itself is the point.

const LIVE = `${MOTION_OK} and (min-width: 64rem)`;

export type Act = {
  id: string;
  /** Its name on the progress rail. */
  name: string;
  state: StoryState;
  body: ReactNode;
};

const at = (x: number) => {
  const [px, py] = proj([x, ROUTE_Y, 0]);
  return { x: px, y: py };
};

export function BusinessStory({
  hero,
  acts,
}: {
  hero: ReactNode;
  acts: Act[];
}) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      gsap.matchMedia().add(LIVE, () => {
        el.dataset.story = "on";
        const live = el.querySelector<SVGSVGElement>("[data-live] svg")!;
        const q = gsap.utils.selector(live);
        const act = (id: string) => el.querySelector<HTMLElement>(`#${id}`)!;
        const sheets = q("[data-sheet]").slice(1);

        // Each act's hand-over is a segment of one timeline, scrubbed by
        // the page: a segment runs while its act comes up the window (its
        // top from 85% to 30% of the window). Every layer starts from the
        // values set here and is only ever tweened *to* its next state, so
        // each act takes over where the one before left off, and jumping
        // or scrolling back replays the same states in order. Time is in
        // pixels of scroll.
        const desk = `${DESK_CENTRE[0]} ${DESK_CENTRE[1]}`;
        const notes = q("[data-label], [data-arrow]");
        gsap.set(sheets, { y: -1.2 });
        gsap.set(q("[data-queue]"), { x: -2.5 });
        gsap.set(notes, { y: 0.6 });
        gsap.set(q("[data-circle]"), {
          scale: 0.85,
          svgOrigin: `${DESK_CENTRE[0]} ${DESK_CENTRE[1] + 3}`,
        });
        gsap.set(q("[data-screen]"), { y: 0.8 });
        gsap.set(q("[data-camera]"), { scale: 1, svgOrigin: desk });

        const segs = [0, 1, 2].map(() =>
          gsap.timeline({ defaults: { ease: "power2.inOut" } }),
        );
        const [problem, analysis, solution] = segs as [
          gsap.core.Timeline,
          gsap.core.Timeline,
          gsap.core.Timeline,
        ];

        // Problem: the colour drains, paper piles up, orders queue.
        problem
          .to(q("[data-lit]"), { opacity: 0, duration: 0.5 })
          .to(sheets, { opacity: 1, y: 0, stagger: 0.07, duration: 0.3 }, 0.2)
          .to(
            q("[data-queue]"),
            {
              opacity: 1,
              x: 0,
              stagger: 0.1,
              duration: 0.4,
              ease: "power3.out",
            },
            0.3,
          );

        // Analysis: the plan (outlines only), closer to the desk; steps
        // named, hand-offs marked, the bottleneck circled.
        analysis
          .to(q("[data-tone]"), { opacity: 0, duration: 0.5 })
          .to(q("[data-camera]"), { scale: 1.05, duration: 1 }, 0)
          .to(notes, { opacity: 1, y: 0, stagger: 0.08, duration: 0.3 }, 0.35)
          .to(
            q("[data-circle]"),
            { opacity: 1, scale: 1, duration: 0.4, ease: "power3.out" },
            0.7,
          );

        // Solution: back to the real thing, minus the mess: the pile goes,
        // the queue clears, one line joins every stop, each gets a screen.
        solution
          .to(q("[data-label], [data-arrow], [data-circle]"), {
            opacity: 0,
            duration: 0.3,
          })
          .to(q("[data-camera]"), { scale: 1, duration: 0.8 }, 0)
          .to(q("[data-tone]"), { opacity: 1, duration: 0.5 }, 0.1)
          .to(
            sheets,
            {
              opacity: 0,
              y: -1.5,
              stagger: { each: 0.04, from: "end" },
              duration: 0.3,
            },
            0.2,
          )
          .to(
            q("[data-queue]"),
            { opacity: 0, x: 2.5, stagger: 0.06, duration: 0.35 },
            0.25,
          )
          .to(
            q("[data-system]"),
            { opacity: 1, stagger: 0.18, duration: 0.3 },
            0.45,
          )
          .to(
            q("[data-screen]"),
            {
              opacity: 1,
              y: 0,
              stagger: 0.12,
              duration: 0.3,
              ease: "power3.out",
            },
            0.6,
          );

        const ids = ["problem", "analysis", "solution"];
        const story = gsap.timeline({ paused: true });
        segs.forEach((t) => story.add(t, 0));
        let from = 0;
        const layout = () => {
          const top = (id: string) =>
            act(id).getBoundingClientRect().top + window.scrollY;
          const vh = window.innerHeight;
          const starts = ids.map((id) => top(id) - 0.85 * vh);
          from = starts[0]!;
          segs.forEach((t, i) => {
            t.startTime(starts[i]! - from);
            t.duration(0.55 * vh);
          });
          return from;
        };
        ScrollTrigger.create({
          animation: story,
          start: () => layout(),
          end: () => from + story.duration(),
          scrub: 0.6,
        });

        // Automation: an order runs the line by itself.
        const runner = q("[data-runner]")[0]!;
        const lit = (i: number) => q(`[data-run="${i}"]`);
        const stop = (i: number) => at(STATIONS[i]!.stop);
        const [tx, ty] = alongX(4);
        const run = gsap
          .timeline({ paused: true, defaults: { ease: "power2.inOut" } })
          .set(runner, { ...at(ROUTE_START), opacity: 0 })
          .to(runner, { opacity: 1, duration: 0.2 })
          .to(runner, { ...stop(0), duration: 0.55 })
          .to(
            lit(0),
            { opacity: 1, duration: 0.35, ease: "power1.out" },
            "-=0.1",
          )
          .to(runner, { ...stop(1), duration: 0.6 })
          .to(
            lit(1),
            { opacity: 1, duration: 0.35, ease: "power1.out" },
            "-=0.1",
          )
          .to(
            q("[data-crate]"),
            { y: -1.1, duration: 0.3, ease: "power2.out" },
            "<",
          )
          .to(q("[data-crate]"), { y: 0, duration: 0.35, ease: "power2.in" })
          .to(runner, { ...stop(2), duration: 0.6 })
          .to(
            q("[data-stamp]"),
            { y: -0.9, duration: 0.18, ease: "power2.out" },
            "-=0.15",
          )
          .to(q("[data-stamp]"), { y: 0, duration: 0.12, ease: "power4.in" })
          .to(q("[data-tick]"), { opacity: 1, duration: 0.2 }, "<0.1")
          .to(lit(2), { opacity: 1, duration: 0.35, ease: "power1.out" }, "<")
          .to(runner, { ...stop(3), duration: 0.6 })
          .to(runner, { opacity: 0, duration: 0.2 })
          .to(lit(3), { opacity: 1, duration: 0.35, ease: "power1.out" }, "<")
          .to(q("[data-truck]"), {
            x: tx,
            y: ty,
            opacity: 0,
            duration: 0.8,
            ease: "power2.in",
          })
          .set(q("[data-truck]"), { x: 0, y: 0 })
          .to(q("[data-truck]"), {
            opacity: 1,
            duration: 0.5,
            ease: "power1.out",
          });
        // Quick enough to finish while the act is read at a normal scroll
        // pace (about three seconds), and it starts as the heading arrives.
        run.timeScale(1.7);
        ScrollTrigger.create({
          trigger: act("automation"),
          start: "top 75%",
          onEnter: () => run.restart(),
          onLeaveBack: () => run.pause(0),
        });

        // The rail: which act is being read (none above the first).
        const links = acts.map((a) =>
          el.querySelector<HTMLElement>(`[data-step="${a.id}"]`),
        );
        const mark = (i: number) =>
          links.forEach((l, j) => l?.toggleAttribute("data-active", i === j));
        acts.forEach((a, i) =>
          ScrollTrigger.create({
            trigger: act(a.id),
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => {
              if (self.isActive) mark(i);
              else if (i === 0 && self.direction < 0) mark(-1);
            },
          }),
        );

        return () => {
          delete el.dataset.story;
        };
      });
    },
    { scope: root },
  );

  const still = "w-full group-data-[story=on]/story:invisible";

  return (
    <div ref={root} className="group/story @container relative">
      {/* The live drawing, pinned beside the acts (laptops, motion). It
          runs past the content column to the window's edge (the root is a
          size container, so 50cqw is half the column), because the line is
          a long diagonal and in the column alone it left the screen empty;
          the rail keeps to the column. */}
      <div
        data-live
        className="pointer-events-none absolute inset-y-0 right-[calc(50cqw-50vw+1.5rem)] left-[38%] hidden group-data-[story=on]/story:block"
      >
        <div className="sticky top-0 flex h-svh flex-col justify-center gap-8 py-[6svh]">
          <nav
            aria-label="The story"
            className="pointer-events-auto mr-[calc(50vw-50cqw-1.5rem)] self-end"
          >
            <ol className="flex gap-6 text-sm">
              {acts.map((a, i) => (
                <li key={a.id}>
                  <a
                    href={`#${a.id}`}
                    data-step={a.id}
                    className="inline-flex min-h-11 items-center gap-2 text-muted transition-colors duration-300 data-[active]:text-accent"
                  >
                    <span className="meta">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {a.name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <StoryDrawing
            state={STATES.hero}
            className="max-h-[80svh] w-full overflow-visible"
          />
        </div>
      </div>

      <section className="grid min-h-[calc(100svh-5rem)] items-center gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>{hero}</div>
        <StoryDrawing state={STATES.hero} className={still} />
      </section>

      {acts.map((a) => (
        <section
          key={a.id}
          id={a.id}
          aria-labelledby={`${a.id}-heading`}
          className="grid scroll-mt-0 items-center gap-8 py-16 lg:min-h-svh lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10"
        >
          <div className="max-w-xl">{a.body}</div>
          <StoryDrawing
            state={a.state}
            className={`order-first lg:order-none ${still}`}
          />
        </section>
      ))}
    </div>
  );
}
