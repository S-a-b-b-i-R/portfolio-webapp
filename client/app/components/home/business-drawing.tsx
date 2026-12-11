import { useEffect, useState } from "react";

import { HERO_WORD_EVENT, WORD_COUNT } from "~/components/home/rotating-word";

// Hero option C: "the whole business" as a small isometric drawing. A
// warehouse with crates (inventory), a shop counter with a till (point of
// sale) and a desk with papers and a stamp (approvals), joined by a path on
// the floor. Plain SVG (DESIGN-BRIEF.md allows isometric drawings, no 3D
// library). The station the rotating word names lights up in clay; on "the
// whole business" all of them and the path do. That last state is what the
// prerendered page, reduced motion and no JavaScript show. Only opacity
// changes. Decorative: the sentence beside it says the same in words.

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

  useEffect(() => {
    const on = (e: Event) => setWord((e as CustomEvent<number>).detail);
    window.addEventListener(HERO_WORD_EVENT, on);
    return () => window.removeEventListener(HERO_WORD_EVENT, on);
  }, []);

  const all = word === WORD_COUNT;

  return (
    <svg
      aria-hidden="true"
      viewBox={VIEWBOX}
      className={`overflow-visible ${className}`}
    >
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
      {STATIONS.map((s, i) => {
        const on = all || word === i;
        return (
          <g key={i}>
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
        );
      })}
    </svg>
  );
}
