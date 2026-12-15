import { Fragment, useRef, useState } from "react";

import type { Contributions } from "~/lib/github.server";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

// A year of GitHub contributions as a small isometric city: one block per
// day, taller for busier days. Plain SVG drawn at build time (no 3D library,
// DESIGN-BRIEF.md). Weeks run left to right, weekdays recede to the back.
// The city builds up week by week the first time it scrolls into view; under
// reduced motion or without JavaScript it is simply there. Hover, tap or the
// arrow keys pick a day: it rises a little in place with a light cap, and the
// readout below names it.

// One step to the next week (right, slightly forward) and to the next
// weekday (right and back), in SVG units.
const U = { x: 11, y: 2 };
const V = { x: 6.5, y: -6 };
const FOOT = 0.78; // block footprint as a share of the step
const HEIGHTS = [2, 12, 22, 34, 48]; // by GitHub's quartile level
const LIFT = 3; // the picked block rises this much

const A = { x: U.x * FOOT, y: U.y * FOOT };
const B = { x: V.x * FOOT, y: V.y * FOOT };

// Top colour per level; the side faces are darker mixes of it.
const TOP = [
  "var(--color-rule)",
  "color-mix(in oklab, var(--color-accent) 35%, var(--color-paper))",
  "color-mix(in oklab, var(--color-accent) 55%, var(--color-paper))",
  "color-mix(in oklab, var(--color-accent) 80%, var(--color-paper))",
  "var(--color-accent)",
];

const DAY_MS = 86_400_000;
const ID = "gh-block-";
const PICKED = "gh-picked-";

type Pt = { x: number; y: number };
const path = (pts: Pt[]) =>
  `M${pts.map((p) => `${+p.x.toFixed(2)},${+p.y.toFixed(2)}`).join("L")}Z`;

/** Faces of a block whose front-left base corner is at 0,0. */
function faces(h: number) {
  const up = (p: Pt) => ({ x: p.x, y: p.y - h });
  const o = { x: 0, y: 0 };
  const ab = { x: A.x + B.x, y: A.y + B.y };
  return {
    top: path([up(o), up(A), up(ab), up(B)]),
    front: path([o, A, up(A), up(o)]),
    side: path([A, ab, up(ab), up(A)]),
  };
}

/** A block in one colour; its side faces are darker mixes of it. */
function Block({
  id,
  h,
  color,
  cap,
}: {
  id: string;
  h: number;
  color: string;
  /** A different top colour, outlined (the picked day). */
  cap?: string;
}) {
  const f = faces(h);
  return (
    <g id={id} style={{ "--c": color } as React.CSSProperties}>
      <path
        d={f.front}
        className="fill-[color-mix(in_oklab,var(--c),black_14%)]"
      />
      <path
        d={f.side}
        className="fill-[color-mix(in_oklab,var(--c),black_30%)]"
      />
      {cap ? (
        <path
          d={f.top}
          style={{ fill: cap }}
          className="stroke-accent stroke-[0.6]"
        />
      ) : (
        <path d={f.top} className="fill-[var(--c)]" />
      )}
    </g>
  );
}

const formatDay = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export function ContributionGraph({ data }: { data: Contributions }) {
  const { levels, counts, total, login } = data;
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const start = new Date(`${data.start}T00:00:00Z`).getTime();
  const offset = new Date(start).getUTCDay(); // Sunday = row 0
  const n = levels.length;

  const days = Array.from({ length: n }, (_, i) => {
    const pos = offset + i;
    const col = Math.floor(pos / 7);
    const row = pos % 7;
    return {
      i,
      col,
      row,
      level: Number(levels[i]),
      x: col * U.x + row * V.x,
      y: col * U.y + row * V.y,
    };
  });
  // Painted one week column at a time, left to right, back weekday first.
  // That is a valid back-to-front order: a block only ever overlaps blocks
  // in its own column or the next one (U.x + V.x is wider than a block).
  // Columns are also what the build-up animates: 53 groups, not 368 blocks.
  const columns: (typeof days)[] = [];
  for (const d of days) (columns[d.col] ??= []).push(d);
  for (const c of columns) c.sort((p, q) => q.row - p.row);

  // Month labels along the front edge, under the first week of each month.
  const months: { x: number; y: number; label: string }[] = [];
  let lastMonth = -1;
  for (const d of days) {
    if (d.row !== 0 && d.i !== 0) continue;
    const date = new Date(start + d.i * DAY_MS);
    if (date.getUTCMonth() === lastMonth) continue;
    lastMonth = date.getUTCMonth();
    const x = d.col * U.x;
    const prev = months.at(-1);
    if (prev && x - prev.x < 3 * U.x) months.pop();
    months.push({
      x,
      y: d.col * U.y + A.y + 12,
      label: date.toLocaleString("en", { month: "short", timeZone: "UTC" }),
    });
  }

  // Bounds of everything drawn, plus room for the lifted block.
  const minX = Math.min(...days.map((d) => d.x)) - 1;
  const maxX = Math.max(...days.map((d) => d.x)) + A.x + B.x + 1;
  const minY =
    Math.min(...days.map((d) => d.y + B.y - HEIGHTS[d.level]!)) - LIFT - 2;
  const maxY =
    Math.max(...months.map((m) => m.y), ...days.map((d) => d.y + A.y)) + 3;
  if (months.length && months.at(-1)!.x + 22 > maxX) months.pop();

  // The build-up is only created when the city comes into view: hiding
  // every column at load made GSAP measure each one while the page was still
  // starting (seconds of blocking time on a phone). Hiding and the first
  // frame of the drop happen together, so nothing flashes.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        ScrollTrigger.create({
          trigger: svgRef.current,
          start: "top 85%",
          once: true,
          onEnter: () =>
            gsap.from(svgRef.current!.querySelectorAll("[data-col]"), {
              y: -28,
              opacity: 0,
              duration: 0.7,
              stagger: 0.022,
            }),
        });
      });
    },
    { scope: svgRef },
  );

  const pick = (target: EventTarget) => {
    const i = (target as Element).closest?.("[data-i]")?.getAttribute("data-i");
    if (i != null) setActive(Number(i));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = {
      ArrowRight: 7,
      ArrowLeft: -7,
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -n,
      End: n,
    };
    if (!(e.key in step)) return;
    e.preventDefault();
    setActive((cur) =>
      cur == null ? n - 1 : Math.min(n - 1, Math.max(0, cur + step[e.key]!)),
    );
  };

  const summary = `${total.toLocaleString("en")} contributions in the last year`;
  const picked = active == null ? null : days[active]!;
  const readout = picked
    ? `${formatDay(start + picked.i * DAY_MS)} · ${counts[picked.i]} ${counts[picked.i] === 1 ? "contribution" : "contributions"}`
    : summary;

  return (
    <figure>
      <svg
        ref={svgRef}
        viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
        // The focus ring only for keyboard focus: a click or tap also focuses
        // the city (so the arrow keys work) but must not outline it.
        className="h-auto w-full touch-manipulation overflow-visible outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent focus-visible:outline-solid"
        role="group"
        aria-label={`GitHub contribution city: ${summary}. Arrow keys move between days.`}
        tabIndex={0}
        onPointerOver={(e) => pick(e.target)}
        onPointerDown={(e) => pick(e.target)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        <defs>
          {HEIGHTS.map((h, level) => (
            <Block key={level} id={`${ID}${level}`} h={h} color={TOP[level]!} />
          ))}
          {/* Picked: clay body with a light cap, the same in both themes. */}
          {HEIGHTS.map((h, level) => (
            <Block
              key={level}
              id={`${PICKED}${level}`}
              h={h}
              color="var(--color-accent)"
              cap="var(--light-paper)"
            />
          ))}
        </defs>

        {months.map((m) => (
          <text
            key={m.x}
            x={m.x}
            y={m.y}
            aria-hidden="true"
            className="fill-muted font-mono text-[8px] uppercase max-sm:hidden"
          >
            {m.label}
          </text>
        ))}

        {columns.map((column, c) => (
          <g key={c} data-col={c}>
            {column.map((d) =>
              d.i === active ? (
                // Drawn in its own place in the painting order, so blocks in
                // front still cover it. The hidden copy keeps the hit area where
                // the pointer is, so the lift never makes the pick jump.
                <Fragment key={d.i}>
                  <use
                    href={`#${PICKED}${d.level}`}
                    x={d.x}
                    y={d.y - LIFT}
                    pointerEvents="none"
                  />
                  <use
                    href={`#${ID}${d.level}`}
                    x={d.x}
                    y={d.y}
                    data-i={d.i}
                    visibility="hidden"
                    pointerEvents="all"
                  />
                </Fragment>
              ) : (
                <use
                  key={d.i}
                  href={`#${ID}${d.level}`}
                  x={d.x}
                  y={d.y}
                  data-i={d.i}
                />
              ),
            )}
          </g>
        ))}
      </svg>

      <figcaption className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p aria-live="polite" className="min-h-[1.5em] meta text-ink">
            {readout}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 meta text-muted">
            <p aria-hidden="true" className="flex items-end gap-1">
              Less
              {HEIGHTS.map((_h, level) => (
                <svg
                  key={level}
                  viewBox={`0 ${B.y - HEIGHTS[4]! - 1} ${A.x + B.x} ${A.y - B.y + HEIGHTS[4]! + 2}`}
                  className="h-5 w-auto"
                >
                  <use href={`#${ID}${level}`} />
                </svg>
              ))}
              More
            </p>
            <a
              href={`https://github.com/${login}`}
              className="whitespace-nowrap link"
            >
              @{login}
            </a>
          </div>
        </div>
        {/* Says the city can be read day by day, and why most of the year
            is flat (review F24). */}
        <p className="mt-4 max-w-[58ch] text-sm text-muted">
          Point at a day, tap one, or use the arrow keys to read its count. Most
          of my work is in private repositories at work, which this graph
          doesn&rsquo;t count.
        </p>
      </figcaption>
    </figure>
  );
}
