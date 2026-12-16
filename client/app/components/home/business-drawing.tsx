import { useEffect, useRef, useState } from "react";

import {
  HERO_STEER_EVENT,
  HERO_WORD_EVENT,
  hoverWord,
  pinWord,
  type Steer,
  WORD_COUNT,
} from "~/components/home/rotating-word";
import { gsap, MOTION_OK } from "~/lib/motion";

// Hero option C: "the whole business" as a small isometric drawing. A
// warehouse with crates (inventory), a shop counter with a till (point of
// sale) and a desk with papers and a stamp (approvals), joined by a path on
// the floor. Plain SVG (DESIGN-BRIEF.md allows isometric drawings, no 3D
// library). The station the rotating word names lights up in clay; on "the
// whole business" all of them and the path do. That last state is what the
// prerendered page, reduced motion and no JavaScript show.
//
// It answers back: a station under the mouse lifts and takes the sentence
// over (a click, or a tap, holds it; the key's buttons do the same from the
// keyboard), a parcel travels the route in step with the word, and with a
// mouse the layers shift a few pixels with the pointer. Transform and
// opacity only. Decorative: the sentence beside it says the same in words.

const U = 22; // one grid unit in SVG units
const C = Math.cos(Math.PI / 6);

type P3 = [x: number, y: number, z: number];
const proj = ([x, y, z]: P3): [number, number] => [
  (x - y) * C * U,
  (x + y) * 0.5 * U - z * U,
];
const pt = (p: P3) =>
  proj(p)
    .map((n) => +n.toFixed(2))
    .join(",");
const poly = (ps: P3[]) => `M${ps.map(pt).join("L")}Z`;
/** An open line through the points. */
const line = (...ps: P3[]) => `M${ps.map(pt).join("L")}`;

/** A box from x,y,z sized w×d×h: the three faces the viewer sees. */
function prism(
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
) {
  const t = z + h;
  return {
    top: poly([
      [x, y, t],
      [x + w, y, t],
      [x + w, y + d, t],
      [x, y + d, t],
    ]),
    left: poly([
      [x, y + d, z],
      [x + w, y + d, z],
      [x + w, y + d, t],
      [x, y + d, t],
    ]),
    right: poly([
      [x + w, y, z],
      [x + w, y + d, z],
      [x + w, y + d, t],
      [x + w, y, t],
    ]),
  };
}

type Box = Parameters<typeof prism>;
type Station = { boxes: Box[]; marks: string[] };

// Three stations in a triangle on the floor: crates on the left, the counter
// at the back right, the desk in front. Within a station, back to front, so
// later boxes paint over earlier ones; the desk, in front of both, comes last.
const STATIONS: Station[] = [
  // Inventory: a pallet and four crates, one stacked, tape across the lids.
  {
    boxes: [
      [0.8, 2.5, 0, 4.2, 4.2, 0.3],
      [1, 2.7, 0.3, 1.8, 1.8, 1.8],
      [1, 2.7, 2.1, 1.8, 1.8, 1.8],
      [3, 2.7, 0.3, 1.8, 1.8, 1.8],
      [1, 4.7, 0.3, 1.8, 1.8, 1.8],
      [3, 4.7, 0.3, 1.8, 1.8, 1.4],
    ],
    marks: [
      line([1, 3.6, 3.9], [2.8, 3.6, 3.9]),
      line([3, 3.6, 2.1], [4.8, 3.6, 2.1]),
      line([1, 5.6, 2.1], [2.8, 5.6, 2.1]),
    ],
  },
  // Point of sale: a counter with a basket and a till with its screen.
  {
    boxes: [
      [6, 0.8, 0, 4.4, 1.8, 1.5],
      [6.5, 1.1, 1.5, 1, 1, 0.5],
      [8.5, 1, 1.5, 1.3, 1.2, 0.6],
      [8.75, 1.1, 2.1, 0.8, 0.12, 0.75],
    ],
    // The till's keypad.
    marks: [
      line([8.8, 1.6, 2.1], [9.5, 1.6, 2.1]),
      line([8.8, 1.9, 2.1], [9.5, 1.9, 2.1]),
    ],
  },
  // Approvals: a desk on four legs, a stack of papers, a stamp.
  {
    boxes: [
      [6.7, 7.2, 0, 0.25, 0.25, 1.3],
      [9.9, 7.2, 0, 0.25, 0.25, 1.3],
      [6.7, 9.2, 0, 0.25, 0.25, 1.3],
      [9.9, 9.2, 0, 0.25, 0.25, 1.3],
      [6.5, 7, 1.3, 3.9, 2.7, 0.25],
      [7, 7.5, 1.55, 1.7, 1.3, 0.35],
      [9.2, 7.7, 1.55, 0.55, 0.55, 0.3],
      [9.35, 7.85, 1.85, 0.25, 0.25, 0.5],
    ],
    // A tick on the top paper.
    marks: [line([7.5, 8.2, 1.9], [7.85, 8.55, 1.9], [8.4, 7.85, 1.9])],
  },
];

// The floor, and the path on it that joins the stations: crates → counter,
// counter → desk.
const FLOOR_BOX: Box = [0, 0, -0.4, 11.5, 10.5, 0.4];
const FLOOR = prism(...FLOOR_BOX);
const ROUTE =
  line([5.2, 4.5, 0], [7.6, 4.5, 0], [7.6, 2.8, 0]) +
  line([9.6, 2.8, 0], [9.6, 6.8, 0]);

// The parcel: a small crate taped shut, centred on its spot on the floor. It
// stops at the crates, the counter and in front of the desk; on "the whole
// business" it slides on under the desk, fades, and is back at the crates.
const PARCEL_TAPE = line([-0.3, 0, 0.5], [0.3, 0, 0.5]);
const PATH: [number, number][] = [
  [5.3, 4.5],
  [7.6, 4.5],
  [7.6, 2.95],
  [9.6, 2.95],
  [9.6, 5.6],
  [9.6, 6.7],
];
const ALONG = PATH.reduce<number[]>(
  (acc, [x, y], i) =>
    i
      ? [
          ...acc,
          acc[i - 1]! + Math.hypot(x - PATH[i - 1]![0], y - PATH[i - 1]![1]),
        ]
      : [0],
  [],
);
const STOPS = [ALONG[0]!, ALONG[2]!, ALONG[4]!];
const END = ALONG[ALONG.length - 1]!;
/** Where on the floor the parcel is, `d` units along the path. */
function spot(d: number) {
  let i = 1;
  while (i < PATH.length - 1 && ALONG[i]! < d) i++;
  const t = (d - ALONG[i - 1]!) / (ALONG[i]! - ALONG[i - 1]! || 1);
  const [ax, ay] = PATH[i - 1]!;
  const [bx, by] = PATH[i]!;
  const [sx, sy] = proj([ax + (bx - ax) * t, ay + (by - ay) * t, 0]);
  return `translate(${sx.toFixed(2)} ${sy.toFixed(2)})`;
}

// How far each layer shifts with the pointer (SVG units, about pixels):
// the floor least, the desk at the front most.
const DEPTH = { floor: 1.5, stations: [3, 2, 5], parcel: 4 };
const PARALLAX = `${MOTION_OK} and (hover: hover) and (pointer: fine)`;

// The viewBox: every corner of every box, plus room for the strokes.
const corners = ([x, y, z, w, d, h]: Box): P3[] =>
  [0, w].flatMap((dx) =>
    [0, d].flatMap((dy) => [0, h].map((dz): P3 => [x + dx, y + dy, z + dz])),
  );
const POINTS = [FLOOR_BOX, ...STATIONS.flatMap((s) => s.boxes)]
  .flatMap(corners)
  .map(proj);
const xs = POINTS.map((p) => p[0]);
const ys = POINTS.map((p) => p[1]);
const PAD = 3;
const VIEWBOX = [
  Math.min(...xs) - PAD,
  Math.min(...ys) - PAD,
  Math.max(...xs) - Math.min(...xs) + 2 * PAD,
  Math.max(...ys) - Math.min(...ys) + 2 * PAD,
]
  .map((n) => +n.toFixed(2))
  .join(" ");

const STROKE = {
  vectorEffect: "non-scaling-stroke",
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

function Boxes({ boxes, lit }: { boxes: Box[]; lit: boolean }) {
  return boxes.map((b, i) => {
    const f = prism(...b);
    return (
      <g key={i} className="stroke-ink" strokeWidth={1.25} {...STROKE}>
        <path
          d={f.left}
          className={
            lit
              ? "fill-[color-mix(in_oklab,var(--color-accent),black_14%)]"
              : "fill-[color-mix(in_oklab,var(--color-ink)_8%,var(--color-paper))]"
          }
        />
        <path
          d={f.right}
          className={
            lit
              ? "fill-[color-mix(in_oklab,var(--color-accent),black_30%)]"
              : "fill-[color-mix(in_oklab,var(--color-ink)_18%,var(--color-paper))]"
          }
        />
        <path d={f.top} className={lit ? "fill-accent" : "fill-paper"} />
      </g>
    );
  });
}

const fade =
  "transition-opacity duration-500 ease-out motion-reduce:transition-none";

export function BusinessDrawing({ className = "" }: { className?: string }) {
  // Which word the sentence shows: a station's index, or WORD_COUNT for
  // "the whole business" (everything lit).
  const [word, setWord] = useState(WORD_COUNT);
  // The station someone is steering with (lifted), if any.
  const [held, setHeld] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const parcel = useRef<SVGGElement>(null);

  useEffect(() => {
    const onWord = (e: Event) => setWord((e as CustomEvent<number>).detail);
    const onSteer = (e: Event) =>
      setHeld((e as CustomEvent<Steer>).detail.word);
    window.addEventListener(HERO_WORD_EVENT, onWord);
    window.addEventListener(HERO_STEER_EVENT, onSteer);
    return () => {
      window.removeEventListener(HERO_WORD_EVENT, onWord);
      window.removeEventListener(HERO_STEER_EVENT, onSteer);
    };
  }, []);

  // The parcel follows the word along the route.
  const along = useRef({ d: 0 });
  useEffect(() => {
    const el = parcel.current;
    if (!el) return;
    const state = along.current;
    const place = () => el.setAttribute("transform", spot(state.d));
    gsap.killTweensOf([state, el]);
    const still = !window.matchMedia(MOTION_OK).matches;
    if (still) {
      state.d = word < WORD_COUNT ? STOPS[word]! : 0;
      place();
      gsap.set(el, { opacity: 1 });
      return;
    }
    const travel = (to: number) =>
      gsap.to(state, {
        d: to,
        duration: 0.35 + Math.abs(to - state.d) * 0.08,
        ease: "power2.inOut",
        onUpdate: place,
      });
    if (word < WORD_COUNT) {
      gsap.to(el, { opacity: 1, duration: 0.2 });
      travel(STOPS[word]!);
    } else if (state.d >= STOPS[2]! - 0.01) {
      // Filed: on under the desk and out, then back at the crates.
      gsap
        .timeline()
        .to(state, {
          d: END,
          duration: 0.4,
          ease: "power1.in",
          onUpdate: place,
        })
        .to(el, { opacity: 0, duration: 0.3 }, "<0.1")
        .call(() => {
          state.d = 0;
          place();
        })
        .to(el, { opacity: 1, duration: 0.35, ease: "power1.out" }, "+=0.15");
    } else {
      travel(0);
    }
  }, [word]);

  // With a mouse, the layers shift a few pixels with the pointer.
  useEffect(() => {
    const root = svg.current;
    if (!root || !window.matchMedia(PARALLAX).matches) return;
    const layers = [...root.querySelectorAll<SVGGElement>("[data-depth]")].map(
      (g) => ({
        depth: Number(g.dataset.depth),
        x: gsap.quickTo(g, "x", { duration: 0.8, ease: "power3.out" }),
        y: gsap.quickTo(g, "y", { duration: 0.8, ease: "power3.out" }),
      }),
    );
    let visible = false;
    const move = (e: PointerEvent) => {
      if (!visible || e.pointerType !== "mouse") return;
      const r = root.getBoundingClientRect();
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / 600);
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / 600);
      for (const l of layers) {
        l.x(nx * l.depth);
        l.y(ny * l.depth * 0.6);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
    });
    io.observe(root);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  const all = word === WORD_COUNT;

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      viewBox={VIEWBOX}
      className={`overflow-visible ${className}`}
    >
      <g data-depth={DEPTH.floor}>
        <g className="stroke-rule" strokeWidth={1} {...STROKE}>
          <path
            d={FLOOR.left}
            className="fill-[color-mix(in_oklab,var(--color-ink)_6%,var(--color-paper))]"
          />
          <path
            d={FLOOR.right}
            className="fill-[color-mix(in_oklab,var(--color-ink)_12%,var(--color-paper))]"
          />
          <path d={FLOOR.top} className="fill-paper" />
        </g>
        <path
          d={ROUTE}
          className="fill-none stroke-muted"
          strokeWidth={1.25}
          strokeDasharray="4 5"
          {...STROKE}
        />
        <path
          d={ROUTE}
          className={`fill-none stroke-accent ${fade} ${all ? "opacity-100" : "opacity-0"}`}
          strokeWidth={2}
          strokeDasharray="4 5"
          {...STROKE}
        />
      </g>
      {STATIONS.map((s, i) => {
        const on = all || word === i;
        return (
          <g key={i}>
            {/* The parcel rides between the counter and the desk in depth. */}
            {i === 2 && (
              <g data-depth={DEPTH.parcel}>
                <g ref={parcel} transform={spot(0)}>
                  <Boxes boxes={[[-0.3, -0.3, 0, 0.6, 0.6, 0.5]]} lit />
                  <path
                    d={PARCEL_TAPE}
                    className="fill-none stroke-paper"
                    strokeWidth={1.25}
                    {...STROKE}
                  />
                </g>
              </g>
            )}
            <g data-depth={DEPTH.stations[i]}>
              <g
                onPointerEnter={(e) =>
                  e.pointerType === "mouse" && hoverWord(i)
                }
                onPointerLeave={(e) =>
                  e.pointerType === "mouse" && hoverWord(null)
                }
                onClick={() => pinWord(i)}
                className={`cursor-pointer transition-[translate] duration-300 ease-out motion-reduce:transition-none ${
                  held === i ? "-translate-y-1.5" : ""
                }`}
              >
                <Boxes boxes={s.boxes} lit={false} />
                <g className={`${fade} ${on ? "opacity-100" : "opacity-0"}`}>
                  <Boxes boxes={s.boxes} lit />
                </g>
                <path
                  d={s.marks.join("")}
                  className={`fill-none ${on ? "stroke-paper" : "stroke-ink"}`}
                  strokeWidth={1.25}
                  {...STROKE}
                />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
