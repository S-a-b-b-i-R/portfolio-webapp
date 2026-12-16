import { type ReactNode, useRef } from "react";

import {
  type Box,
  faces,
  type Fit,
  fit,
  FLOOR,
  LINE_BOUNDS,
  proj,
  type Rect,
  ROUTE,
  ROUTE_END,
  ROUTE_START,
  ROUTE_Y,
  STATION_BOUNDS,
  type Station,
  STATIONS,
  STOPS,
  viewBox,
} from "~/components/walk/scene";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

// Direction A, prototype (/walk): the page is a walk along the business's
// production line. The hero shows the whole line. Scrolling on, the line
// shrinks into the corner, and the station the section is about rises off
// it, comes forward and settles beside the content; further on it goes back
// to its slot on the line as the next one rises. A parcel rides the route to
// show where you are.
//
// How: every drawing is in the markup as a small static SVG (the hero's line,
// each section's station, the closing line): that is what phones, reduced
// motion, no JavaScript and the prerendered page show. On a laptop or wider
// with motion allowed, one sticky stage takes over: the same geometry drawn
// once, with each part moved by an SVG transform computed from where the
// static drawings sit, so the stage starts and ends exactly on them. Native
// scroll drives it (ScrollTrigger), smoothed a little.

const STAGE = `${MOTION_OK} and (min-width: 64rem)`;
const SMALL = `${MOTION_OK} and (max-width: 63.99rem)`;

const STROKE = {
  vectorEffect: "non-scaling-stroke",
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const TONES = {
  plain: {
    left: "fill-[color-mix(in_oklab,var(--color-ink)_8%,var(--color-paper))]",
    right: "fill-[color-mix(in_oklab,var(--color-ink)_18%,var(--color-paper))]",
    top: "fill-paper",
  },
  lit: {
    left: "fill-[color-mix(in_oklab,var(--color-accent),black_14%)]",
    right: "fill-[color-mix(in_oklab,var(--color-accent),black_30%)]",
    top: "fill-accent",
  },
};

function Boxes({ boxes, lit }: { boxes: Box[]; lit: boolean }) {
  return boxes.map((b, i) => {
    const f = faces(b);
    const t = lit && b[6] !== "paper" ? TONES.lit : TONES.plain;
    return (
      <g key={i} className="stroke-ink" strokeWidth={1.25}>
        <path d={f.left} className={t.left} {...STROKE} />
        <path d={f.right} className={t.right} {...STROKE} />
        <path d={f.top} className={t.top} {...STROKE} />
      </g>
    );
  });
}

/** A station: plain, with a clay copy over it whose opacity says how lit. */
function StationArt({
  station,
  lit,
  litRef,
}: {
  station: Station;
  /** Static drawings: lit or not. The stage sets the opacity itself. */
  lit?: boolean;
  litRef?: (el: SVGGElement | null) => void;
}) {
  const marks = station.marks.join("");
  return (
    <>
      <Boxes boxes={station.boxes} lit={false} />
      <path
        d={marks}
        className="fill-none stroke-ink"
        strokeWidth={1.25}
        {...STROKE}
      />
      <g ref={litRef} opacity={lit === false ? 0 : 1}>
        <Boxes boxes={station.boxes} lit />
        <path
          d={marks}
          className="fill-none stroke-paper"
          strokeWidth={1.25}
          {...STROKE}
        />
      </g>
    </>
  );
}

const FLOOR_FACES = faces(FLOOR);
function FloorArt() {
  return (
    <>
      <g className="stroke-rule" strokeWidth={1}>
        <path
          d={FLOOR_FACES.left}
          className="fill-[color-mix(in_oklab,var(--color-ink)_6%,var(--color-paper))]"
          {...STROKE}
        />
        <path
          d={FLOOR_FACES.right}
          className="fill-[color-mix(in_oklab,var(--color-ink)_12%,var(--color-paper))]"
          {...STROKE}
        />
        <path d={FLOOR_FACES.top} className="fill-paper" {...STROKE} />
      </g>
      <path
        d={ROUTE}
        className="fill-none stroke-accent"
        strokeWidth={1.5}
        strokeDasharray="5 6"
        {...STROKE}
      />
    </>
  );
}

const PARCEL: Box = [-0.5, -0.5, 0, 1, 1, 0.8];
const parcelAt = (x: number) => {
  const [px, py] = proj([x, ROUTE_Y, 0]);
  return `translate(${px.toFixed(3)} ${py.toFixed(3)})`;
};

/** The whole line as a static drawing (hero and close). */
function LineDrawing({
  parcelX,
  className,
}: {
  /** Where the parcel waits: at the start in the hero, the end at the close. */
  parcelX: number;
  className: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox(LINE_BOUNDS)}
      className={`walk-static ${className}`}
    >
      <FloorArt />
      {STATIONS.map((s) => (
        <g key={s.name}>
          <StationArt station={s} lit />
        </g>
      ))}
      <g transform={parcelAt(parcelX)}>
        <Boxes boxes={[PARCEL]} lit />
      </g>
    </svg>
  );
}

/** One station as a static drawing: where it docks beside its section. */
export function StationDrawing({
  index,
  className,
}: {
  index: number;
  className: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox(STATION_BOUNDS[index]!)}
      data-dock={index}
      className={`walk-static ${className}`}
    >
      <StationArt station={STATIONS[index]!} lit />
    </svg>
  );
}

// ——— The scroll stage ———

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
/** 0 → 1 as n goes from a to b. */
const ramp = (n: number, a: number, b: number) => clamp01((n - a) / (b - a));
const ease = gsap.parseEase("power2.inOut");
/** Gathers pace, then a long soft landing. */
const landing = gsap.parseEase("power3.inOut");
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixFit = (a: Fit, b: Fit, k: number): Fit => ({
  s: mix(a.s, b.s, k),
  x: mix(a.x, b.x, k),
  y: mix(a.y, b.y, k),
});
const matrix = (f: Fit, dy = 0) =>
  `matrix(${f.s} 0 0 ${f.s} ${f.x} ${f.y + dy})`;

/**
 * `children`: the sections, in order. The first is the hero (holds the line
 * at its start), the last the close (holds the line at its end); each one
 * between is one station's (holds that station's dock).
 */
export function BusinessWalk({
  hero,
  stations,
  close,
}: {
  hero: ReactNode;
  stations: { index: number; body: ReactNode }[];
  close: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const lineGroup = useRef<SVGGElement>(null);
  const parcel = useRef<SVGGElement>(null);
  const parcelLine = useRef<SVGGElement>(null);
  const groups = useRef<(SVGGElement | null)[]>([]);
  const lits = useRef<(SVGGElement | null)[]>([]);
  const slots = useRef<(SVGPathElement | null)[]>([]);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      // Phones and tablets: each station rises into place once.
      mm.add(SMALL, () => {
        for (const d of el.querySelectorAll<SVGSVGElement>("[data-dock]")) {
          gsap.from(d, {
            y: 56,
            opacity: 0,
            duration: 1.1,
            scrollTrigger: { trigger: d, start: "top 85%", once: true },
          });
        }
      });

      mm.add(STAGE, () => {
        el.dataset.walk = "on";
        const stage = el.querySelector<HTMLElement>("[data-stage]")!;
        const sections = [...el.querySelectorAll<HTMLElement>("[data-stop]")];
        const n = sections.length - 1;
        // Which station each stop docks: none for the hero and the close.
        const docked = sections.map((s) =>
          s.dataset.station ? Number(s.dataset.station) : -1,
        );
        const holders = sections.map((s) => s.querySelector("[data-line]")!);
        const docks = sections.map((s) => s.querySelector("[data-dock]"));
        const stopX = sections.map((_, i) =>
          i === 0
            ? ROUTE_START + 1
            : i === n
              ? ROUTE_END - 1
              : STOPS[docked[i]!]!,
        );

        // Where a static drawing is on the stage right now. Read live every
        // frame: the station columns are sticky, so while a section is in
        // view its dock and its small line hold still and the stage holds
        // still with them; between sections they scroll, and so does the
        // stage's picture of them. A few rects, no layout writes.
        const on = (node: Element): Rect => {
          const r = node.getBoundingClientRect();
          const st = stage.getBoundingClientRect();
          return {
            x: r.left - st.left,
            y: r.top - st.top,
            w: r.width,
            h: r.height,
          };
        };

        // Scroll → stop and hand-off. The hand-off from stop i to i+1 runs
        // while section i+1 slides in from the bottom of the window to the
        // top (the moment section i's sticky column lets go); between
        // hand-offs nothing changes but the live positions.
        let tops: number[] = [];
        const measure = () => {
          tops = sections.map(
            (s) => s.getBoundingClientRect().top + window.scrollY,
          );
        };
        const progress = (y: number) => {
          const vh = window.innerHeight;
          for (let i = 0; i < n; i++) {
            const end = tops[i + 1]!;
            if (y < end) return i + ramp(y, end - vh, end);
          }
          return n;
        };

        const place = (g: SVGGElement | null | undefined, f: Fit, dy = 0) =>
          g?.setAttribute("transform", matrix(f, dy));

        let u = 0; // stop index + hand-off progress, smoothed
        const render = () => {
          const i = Math.min(n - 1, Math.floor(u));
          const h = u - i;
          // How far out each station is (1 = docked). The outgoing one goes
          // back in the first part of the hand-off, the incoming one rises
          // in the second, with a little overlap: one replaces the other.
          const aways = STATIONS.map((_, j) => {
            const home = docked.indexOf(j);
            return home === i
              ? 1 - ramp(h, 0, 0.55)
              : home === i + 1
                ? ramp(h, 0.4, 1)
                : 0;
          });

          // Read everything first, then write: no layout thrash.
          const from = on(holders[i]!);
          const to = on(holders[i + 1]!);
          const dockRects = STATIONS.map((_, j) => {
            const d = docks[docked.indexOf(j)];
            return aways[j]! > 0 && d ? on(d) : null;
          });

          // From this stop's holder to the next one's, linearly: while one
          // column scrolls out and the next scrolls in, the line holds its
          // corner. The centre is interpolated, not the corner, so it
          // shrinks about itself.
          const a = fit(LINE_BOUNDS, from);
          const b = fit(LINE_BOUNDS, to);
          const cx = LINE_BOUNDS.x + LINE_BOUNDS.w / 2;
          const cy = LINE_BOUNDS.y + LINE_BOUNDS.h / 2;
          const sc = mix(a.s, b.s, h);
          const lf: Fit = {
            s: sc,
            x: mix(a.x + a.s * cx, b.x + b.s * cx, h) - sc * cx,
            y: mix(a.y + a.s * cy, b.y + b.s * cy, h) - sc * cy,
          };
          place(lineGroup.current, lf);
          place(parcelLine.current, lf);

          // The whole line is lit in the hero and at the close.
          const allLit = i === 0 ? 1 - ramp(h, 0, 0.45) : 0;
          const closeLit = i === n - 1 ? ramp(h, 0.5, 1) : 0;

          STATIONS.forEach((_, j) => {
            const away = aways[j]!;
            const dock = dockRects[j];
            // Up off the line first, then across, then a soft landing into
            // its column.
            const lift = -40 * ramp(away, 0, 0.2) * (1 - ramp(away, 0.5, 0.9));
            const travel = landing(ramp(away, 0.15, 1));
            const f = dock
              ? mixFit(lf, fit(STATION_BOUNDS[j]!, dock), travel)
              : lf;
            place(groups.current[j], f, lift);
            lits.current[j]?.setAttribute(
              "opacity",
              Math.max(allLit, closeLit, ramp(away, 0, 0.3)).toFixed(3),
            );
            slots.current[j]?.setAttribute(
              "opacity",
              ramp(away, 0.05, 0.3).toFixed(3),
            );
          });

          const px = mix(stopX[i]!, stopX[i + 1]!, ease(ramp(h, 0.2, 0.9)));
          parcel.current?.setAttribute("transform", parcelAt(px));
        };

        // Only the hand-off progress is smoothed (a short catch-up, so a
        // wheel's steps read as one movement); positions are always live,
        // so a docked station never drifts from its column.
        const state = { u: 0 };
        const follow = gsap.quickTo(state, "u", {
          duration: 0.35,
          ease: "power2.out",
          onUpdate: () => {
            u = state.u;
            render();
          },
        });
        measure();
        state.u = u = progress(window.scrollY);
        render();

        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            follow(progress(self.scroll()));
            render();
          },
          onRefresh: () => {
            measure();
            render();
          },
        });

        return () => {
          trigger.kill();
          delete el.dataset.walk;
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="group/walk relative">
      {/* The stage: off until the walk is on (laptops, motion allowed). */}
      <div
        aria-hidden="true"
        data-stage
        className="pointer-events-none sticky top-0 z-0 -mb-[100svh] hidden h-svh group-data-[walk=on]/walk:block"
      >
        <svg className="size-full overflow-visible">
          <g ref={lineGroup}>
            <FloorArt />
            {STATIONS.map((s, j) => {
              const [x0, y0, x1, y1] = s.slot;
              return (
                <path
                  key={s.name}
                  ref={(e) => {
                    slots.current[j] = e;
                  }}
                  d={`M${[
                    proj([x0, y0, 0]),
                    proj([x1, y0, 0]),
                    proj([x1, y1, 0]),
                    proj([x0, y1, 0]),
                  ]
                    .map((p) => p.join(","))
                    .join("L")}Z`}
                  opacity={0}
                  className="fill-[color-mix(in_oklab,var(--color-ink)_5%,var(--color-paper))] stroke-muted"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                  {...STROKE}
                />
              );
            })}
          </g>
          {STATIONS.map((s, j) => (
            <g
              key={s.name}
              ref={(e) => {
                groups.current[j] = e;
              }}
            >
              <StationArt
                station={s}
                litRef={(e) => {
                  lits.current[j] = e;
                }}
              />
            </g>
          ))}
          {/* In front of the stations, on the line's own transform. */}
          <g ref={parcelLine}>
            <g ref={parcel}>
              <Boxes boxes={[PARCEL]} lit />
            </g>
          </g>
        </svg>
      </div>

      <section
        data-stop
        className="relative z-10 grid min-h-[calc(100svh-5rem)] items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div>{hero}</div>
        <div className="relative h-[42svh] lg:h-[70svh]">
          <div data-line className="absolute inset-0">
            <LineDrawing
              parcelX={ROUTE_START + 1}
              className="size-full group-data-[walk=on]/walk:invisible"
            />
          </div>
        </div>
      </section>

      {stations.map(({ index, body }) => (
        <section
          key={index}
          data-stop
          data-station={index}
          className="relative z-10 grid gap-10 py-16 lg:min-h-[180svh] lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-start lg:py-0"
        >
          <div className="lg:pt-[12svh] lg:pb-[24svh]">{body}</div>
          {/* Pinned while the section scrolls: the station docks here. */}
          <div className="order-first flex flex-col lg:sticky lg:top-0 lg:order-none lg:h-svh lg:py-[8svh]">
            <StationDrawing
              index={index}
              className="h-[34svh] w-full group-data-[walk=on]/walk:invisible lg:h-auto lg:min-h-0 lg:flex-1"
            />
            <p className="mt-4 text-center font-display text-2xl text-muted italic lg:mt-2">
              {STATIONS[index]!.name}
            </p>
            {/* Where the line waits, small, while a station is out. */}
            <div data-line className="mt-6 hidden h-[22svh] lg:block" />
          </div>
        </section>
      ))}

      <section
        data-stop
        className="relative z-10 flex min-h-svh flex-col justify-center gap-12 py-16"
      >
        <div className="relative h-[46svh]">
          <div data-line className="absolute inset-0">
            <LineDrawing
              parcelX={ROUTE_END - 1}
              className="size-full group-data-[walk=on]/walk:invisible"
            />
          </div>
        </div>
        <div>{close}</div>
      </section>
    </div>
  );
}
