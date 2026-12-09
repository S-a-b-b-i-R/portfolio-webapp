import type { Contributions } from "~/lib/github.server";

// A year of GitHub contributions as a static SVG (data fetched at build
// time). Weeks are columns, Sunday on top, as on GitHub. Too wide for a
// phone, so it scrolls sideways there; row-reverse makes the scroll start at
// the newest weeks without any script.

const CELL = 11;
const STEP = 14;
const TOP = 18; // room for the month labels
const LABEL = 24; // a three-letter month label, roughly

// Level 0 is a hairline-coloured cell; 1–4 step up the accent.
const FILL = [
  "fill-rule",
  "fill-accent/35",
  "fill-accent/55",
  "fill-accent/80",
  "fill-accent",
];

const DAY_MS = 86_400_000;
const monthName = (d: Date) =>
  d.toLocaleString("en", { month: "short", timeZone: "UTC" });

export function ContributionGraph({ data }: { data: Contributions }) {
  const { levels, total, login } = data;
  const start = new Date(`${data.start}T00:00:00Z`).getTime();
  // Day i sits in column ⌊(offset + i) / 7⌋, row (offset + i) mod 7.
  const offset = new Date(start).getUTCDay();
  const columns = Math.ceil((offset + levels.length) / 7);
  const width = columns * STEP - (STEP - CELL);
  const height = TOP + 7 * STEP - (STEP - CELL);

  // A month label above the first column that starts in a new month, unless
  // it would crowd the previous label (then the later month wins).
  const months: { x: number; label: string }[] = [];
  let lastMonth = -1;
  for (let col = 0; col < columns; col++) {
    const d = new Date(start + Math.max(0, col * 7 - offset) * DAY_MS);
    if (d.getUTCMonth() === lastMonth) continue;
    lastMonth = d.getUTCMonth();
    const x = col * STEP;
    const prev = months.at(-1);
    if (prev && x - prev.x < 3 * STEP) months.pop();
    months.push({ x, label: monthName(d) });
  }
  // A label that would run past the right edge is left out.
  if (months.length && months.at(-1)!.x + LABEL > width) months.pop();

  const summary = `${total.toLocaleString("en")} contributions on GitHub in the last year`;

  return (
    <figure>
      <div
        role="region"
        aria-label="GitHub contributions, scrolls sideways"
        tabIndex={0}
        className="flex flex-row-reverse overflow-x-auto pb-2 focus-visible:outline-offset-4"
      >
        <svg
          role="img"
          aria-label={summary}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          // Left-aligned when it fits (row-reverse would push it right).
          className="mr-auto shrink-0"
        >
          {months.map((m) => (
            <text
              key={m.x}
              x={m.x}
              y={10}
              className="fill-muted font-mono text-[10px] uppercase"
            >
              {m.label}
            </text>
          ))}
          {[...levels].map((level, i) => (
            <rect
              key={i}
              x={Math.floor((offset + i) / 7) * STEP}
              y={TOP + ((offset + i) % 7) * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              className={FILL[Number(level)]}
            />
          ))}
        </svg>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="meta text-muted">
          {total.toLocaleString("en")} contributions in the last year ·{" "}
          <a
            href={`https://github.com/${login}`}
            className="whitespace-nowrap underline hover:text-accent"
          >
            @{login}
          </a>
        </p>
        <p
          aria-hidden="true"
          className="flex items-center gap-1 meta text-muted"
        >
          Less
          {FILL.map((f) => (
            <svg key={f} width={CELL} height={CELL} className="mx-px">
              <rect width={CELL} height={CELL} rx={2} className={f} />
            </svg>
          ))}
          More
        </p>
      </figcaption>
    </figure>
  );
}
