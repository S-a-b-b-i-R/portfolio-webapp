import {
  ARROWS,
  type Box,
  CIRCLE,
  CIRCLE_NOTE,
  CRATE,
  DESK,
  faces,
  FLOOR,
  PARCEL,
  parcelAt,
  proj,
  QUEUE,
  ROUTE,
  ROUTE_START,
  SHEETS,
  type Solid,
  STAMP,
  STATIONS,
  SYSTEM,
  TICK,
  TRUCK,
  VIEWBOX,
} from "~/components/story/scene";

// The business in one state of the story. The same markup serves the still
// drawings (one per act: phones, reduced motion, no JavaScript) and the live
// one beside the story, whose layers business-story.tsx fades and moves by
// their data attributes. Every box is drawn in layers: a plan (paper and
// ink, the analysis view), its plain tones over that, and clay over those.

/** How much of each layer shows, 0 to 1. */
export type StoryState = {
  /** Plain tones over the plan (0 = the plan, outlines only). */
  tone: number;
  /** The whole line in clay (the hero). */
  lit: number;
  /** Each station in clay (lit one by one as the order runs). */
  run: [number, number, number, number];
  /** The paper pile and the orders queuing at the desk. */
  pile: number;
  queue: number;
  /** The analysis: labels, hand-off arrows, the bottleneck circled. */
  labels: number;
  circle: number;
  /** The system: the clay line joining the stops, and the screens. */
  system: number;
  screens: number;
  /** One approved document on the desk. */
  tick: number;
};

const none: StoryState["run"] = [0, 0, 0, 0];
const all: StoryState["run"] = [1, 1, 1, 1];
export const STATES = {
  hero: {
    tone: 1,
    lit: 1,
    run: none,
    pile: 0,
    queue: 0,
    labels: 0,
    circle: 0,
    system: 0,
    screens: 0,
    tick: 0,
  },
  problem: {
    tone: 1,
    lit: 0,
    run: none,
    pile: 1,
    queue: 1,
    labels: 0,
    circle: 0,
    system: 0,
    screens: 0,
    tick: 0,
  },
  analysis: {
    tone: 0,
    lit: 0,
    run: none,
    pile: 1,
    queue: 1,
    labels: 1,
    circle: 1,
    system: 0,
    screens: 0,
    tick: 0,
  },
  solution: {
    tone: 1,
    lit: 0,
    run: none,
    pile: 0,
    queue: 0,
    labels: 0,
    circle: 0,
    system: 1,
    screens: 1,
    tick: 0,
  },
  automation: {
    tone: 1,
    lit: 0,
    run: all,
    pile: 0,
    queue: 0,
    labels: 0,
    circle: 0,
    system: 1,
    screens: 1,
    tick: 1,
  },
} satisfies Record<string, StoryState>;

const STROKE = {
  vectorEffect: "non-scaling-stroke",
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const FILLS = {
  plan: ["fill-paper", "fill-paper", "fill-paper"],
  tone: [
    "fill-[color-mix(in_oklab,var(--color-ink)_8%,var(--color-paper))]",
    "fill-[color-mix(in_oklab,var(--color-ink)_18%,var(--color-paper))]",
    "fill-paper",
  ],
  lit: [
    "fill-[color-mix(in_oklab,var(--color-accent),black_14%)]",
    "fill-[color-mix(in_oklab,var(--color-accent),black_30%)]",
    "fill-accent",
  ],
} as const;

function Faces({ boxes, fill }: { boxes: Box[]; fill: keyof typeof FILLS }) {
  return boxes.map((b, i) => {
    const f = faces(b);
    // Paper boxes (tills, pallets, the truck's box) stay paper-toned.
    const [l, r, t] =
      fill === "lit" && b[6] === "paper" ? FILLS.tone : FILLS[fill];
    return (
      <g key={i} className="stroke-ink" strokeWidth={1.1}>
        <path d={f.left} className={l} {...STROKE} />
        <path d={f.right} className={r} {...STROKE} />
        <path d={f.top} className={t} {...STROKE} />
      </g>
    );
  });
}

/** A solid in all its layers. `station`: whose clay it shares. */
function SolidArt({
  solid,
  station,
  s,
}: {
  solid: Solid;
  station: number;
  s: StoryState;
}) {
  const marks = solid.marks?.join("");
  const ink = marks && (
    <path
      d={marks}
      className="fill-none stroke-ink"
      strokeWidth={1.1}
      {...STROKE}
    />
  );
  const paperInk = marks && (
    <path
      d={marks}
      className="fill-none stroke-paper"
      strokeWidth={1.1}
      {...STROKE}
    />
  );
  return (
    <>
      <Faces boxes={solid.boxes} fill="plan" />
      {ink}
      <g data-tone opacity={s.tone}>
        <Faces boxes={solid.boxes} fill="tone" />
        {ink}
      </g>
      <g data-lit opacity={s.lit}>
        <Faces boxes={solid.boxes} fill="lit" />
        {paperInk}
      </g>
      <g data-run={station} opacity={s.run[station]}>
        <Faces boxes={solid.boxes} fill="lit" />
        {paperInk}
      </g>
    </>
  );
}

const FLOOR_FACES = faces(FLOOR);

export function StoryDrawing({
  state: s,
  className,
}: {
  state: StoryState;
  className?: string;
}) {
  const [noteX, noteY] = proj(CIRCLE_NOTE);
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} className={className}>
      <g data-camera>
        {/* Floor and route. */}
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
          className="fill-none stroke-muted"
          strokeWidth={1.1}
          strokeDasharray="4 6"
          {...STROKE}
        />

        {/* Analysis: the bottleneck circled, hand-offs marked. */}
        <g data-circle opacity={s.circle}>
          <path
            d={CIRCLE}
            className="fill-[color-mix(in_oklab,var(--color-accent)_8%,transparent)] stroke-accent"
            strokeWidth={1.75}
            {...STROKE}
          />
        </g>
        {ARROWS.map((d, i) => (
          <path
            key={i}
            data-arrow
            opacity={s.labels}
            d={d}
            className="fill-none stroke-ink"
            strokeWidth={1.4}
            {...STROKE}
          />
        ))}

        {/* The system: one line joining every stop. */}
        {SYSTEM.map((d, i) => (
          <path
            key={i}
            data-system
            opacity={s.system}
            d={d}
            className="fill-none stroke-accent"
            strokeWidth={3}
            {...STROKE}
          />
        ))}

        {/* The counter, then the warehouse with its crate. */}
        <SolidArt solid={STATIONS[0]!.body} station={0} s={s} />
        <SolidArt solid={STATIONS[1]!.body} station={1} s={s} />
        <g data-crate>
          <SolidArt solid={CRATE} station={1} s={s} />
        </g>

        {/* The desk: the pile, the one approved document, the stamp. */}
        <SolidArt solid={DESK.body} station={2} s={s} />
        <g data-pile>
          {SHEETS.map((b, k) => (
            <g key={k} data-sheet={k} opacity={k === 0 ? 1 : s.pile}>
              <Faces boxes={[b]} fill="plan" />
            </g>
          ))}
        </g>
        <path
          data-tick
          opacity={s.tick}
          d={TICK}
          className="fill-none stroke-accent"
          strokeWidth={1.75}
          {...STROKE}
        />
        <g data-stamp>
          <SolidArt solid={STAMP} station={2} s={s} />
        </g>

        {/* Screens on posts, one per station, once there is a system. */}
        {STATIONS.map((st, i) => (
          <g key={i} data-screen opacity={s.screens}>
            <SolidArt solid={st.screen} station={i} s={s} />
          </g>
        ))}

        <g data-truck>
          <SolidArt solid={TRUCK.body} station={3} s={s} />
        </g>

        {/* Orders stuck in front of the desk. */}
        {QUEUE.map((x, i) => (
          <g key={i} transform={parcelAt(x)}>
            <g data-queue opacity={s.queue}>
              <Faces boxes={[PARCEL]} fill="tone" />
            </g>
          </g>
        ))}
        {/* The order that runs the line (automation). */}
        <g data-runner opacity={0} transform={parcelAt(ROUTE_START)}>
          <Faces boxes={[PARCEL]} fill="lit" />
        </g>

        {/* Labels written over the plan. */}
        {STATIONS.map((st) => {
          const [x, y] = proj(st.labelAt);
          return (
            <g key={st.label} data-label opacity={s.labels}>
              <line
                x1={x}
                y1={y}
                x2={x}
                y2={y - 1.3}
                className="stroke-ink"
                strokeWidth={1}
                {...STROKE}
              />
              <text
                x={x}
                y={y - 1.7}
                textAnchor="middle"
                className="fill-ink font-mono uppercase"
                fontSize={1.05}
                letterSpacing={0.08}
              >
                {st.label}
              </text>
            </g>
          );
        })}
        <text
          data-circle
          opacity={s.circle}
          x={noteX}
          y={noteY}
          textAnchor="end"
          className="fill-accent font-display italic"
          fontSize={1.9}
        >
          Waits here.
        </text>
      </g>
    </svg>
  );
}
