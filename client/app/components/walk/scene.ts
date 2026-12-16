// The business as one production line, in isometric units (prototype for
// direction A, /walk). Four stations stand in a row along the x axis: the
// warehouse, the counter, the approvals desk and dispatch. A dashed route
// runs in front of them. Plain geometry: business-walk.tsx draws it, once
// small and static, once on the scroll stage.

export type P3 = [x: number, y: number, z: number];
/** x, y, z, width (x), depth (y), height (z); "paper" boxes never turn clay. */
export type Box = [number, number, number, number, number, number, "paper"?];

const C = Math.cos(Math.PI / 6);
/** Isometric projection, 1 unit = 1 SVG unit (the stage scales it). */
export const proj = ([x, y, z]: P3): [number, number] => [
  (x - y) * C,
  (x + y) * 0.5 - z,
];
const pt = (p: P3) =>
  proj(p)
    .map((n) => +n.toFixed(3))
    .join(",");
export const poly = (ps: P3[]) => `M${ps.map(pt).join("L")}Z`;
export const line = (...ps: P3[]) => `M${ps.map(pt).join("L")}`;

/** The three faces of a box the viewer sees. */
export function faces([x, y, z, w, d, h]: Box) {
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

export type Station = {
  name: string;
  /** Back to front. */
  boxes: Box[];
  marks: string[];
  /** Where it stands on the floor (x0, y0, x1, y1): its slot on the line. */
  slot: [number, number, number, number];
};

export const STATIONS: Station[] = [
  {
    name: "The warehouse",
    boxes: [
      [1, 1, 0, 6, 5, 0.4, "paper"],
      [1.3, 1.3, 0.4, 2.6, 2.3, 2.4],
      [4.1, 1.3, 0.4, 2.6, 2.3, 2.4],
      [1.3, 3.7, 0.4, 2.6, 2.3, 2.4],
      [4.1, 3.7, 0.4, 2.6, 2.3, 2.4],
      [2.6, 2.4, 2.8, 2.6, 2.3, 2.4],
    ],
    // Tape across the lids.
    marks: [
      line([1.3, 2.45, 2.8], [3.9, 2.45, 2.8]),
      line([4.1, 4.85, 2.8], [6.7, 4.85, 2.8]),
      line([2.6, 3.55, 5.2], [5.2, 3.55, 5.2]),
    ],
    slot: [0.6, 0.6, 7.4, 6.4],
  },
  {
    name: "The counter",
    boxes: [
      [13, 1.5, 0, 6, 3, 2.2],
      [13.6, 2, 2.2, 1.5, 1.4, 0.8, "paper"],
      [16.4, 2.1, 2.2, 1.9, 1.6, 0.7, "paper"],
      [16.75, 2.25, 2.9, 1.2, 0.16, 1.1, "paper"],
    ],
    // The till's keypad.
    marks: [
      line([16.6, 2.9, 2.9], [18.1, 2.9, 2.9]),
      line([16.6, 3.3, 2.9], [18.1, 3.3, 2.9]),
    ],
    slot: [12.6, 1.1, 19.4, 4.9],
  },
  {
    name: "The approvals desk",
    boxes: [
      [23.7, 2.2, 0, 0.35, 0.35, 2],
      [28.1, 2.2, 0, 0.35, 0.35, 2],
      [23.7, 4.8, 0, 0.35, 0.35, 2],
      [28.1, 4.8, 0, 0.35, 0.35, 2],
      [23.5, 2, 2, 5, 3.2, 0.35],
      [24.4, 2.6, 2.35, 2.2, 1.6, 0.3, "paper"],
      [27.2, 2.8, 2.35, 0.7, 0.7, 0.35],
      [27.4, 3, 2.7, 0.3, 0.3, 0.7],
    ],
    // A tick on the top paper.
    marks: [line([25, 3.4, 2.65], [25.4, 3.8, 2.65], [26.1, 3, 2.65])],
    slot: [23.1, 1.6, 28.9, 5.6],
  },
  {
    name: "Dispatch",
    boxes: [
      [31.4, 4.1, 0, 1, 0.4, 0.8, "paper"],
      [34.6, 4.1, 0, 1, 0.4, 0.8, "paper"],
      [31, 1.8, 0.4, 4.5, 2.6, 2.8, "paper"],
      [35.5, 1.9, 0.4, 1.8, 2.4, 1.9],
      [36.2, 2.2, 2.3, 1, 1.8, 0.05, "paper"],
    ],
    marks: [line([32, 4.4, 1.6], [34.6, 4.4, 1.6])],
    slot: [30.6, 1.4, 37.7, 4.8],
  },
];

/** The floor slab the line stands on. */
export const FLOOR: Box = [0, 0, -0.4, 38.5, 9, 0.4];
/** The route in front of the stations, and where the parcel rides on it. */
export const ROUTE_Y = 7.4;
export const ROUTE = line([0.8, ROUTE_Y, 0], [37.7, ROUTE_Y, 0]);
/** Where along the route (x) the parcel waits for each station. */
export const STOPS = STATIONS.map((s) => (s.slot[0] + s.slot[2]) / 2);
export const ROUTE_START = 0.8;
export const ROUTE_END = 37.7;

export type Rect = { x: number; y: number; w: number; h: number };

function bounds(boxes: Box[]): Rect {
  const pts = boxes.flatMap(([x, y, z, w, d, h]) =>
    [0, w].flatMap((dx) =>
      [0, d].flatMap((dy) =>
        [0, h].map((dz) => proj([x + dx, y + dy, z + dz])),
      ),
    ),
  );
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** The whole line, floor and stations. */
export const LINE_BOUNDS = bounds([FLOOR, ...STATIONS.flatMap((s) => s.boxes)]);
export const STATION_BOUNDS = STATIONS.map((s) => bounds(s.boxes));

/** A little room for the strokes around a drawing. */
export const padded = (r: Rect, pad = 0.6): Rect => ({
  x: r.x - pad,
  y: r.y - pad,
  w: r.w + 2 * pad,
  h: r.h + 2 * pad,
});

/** The viewBox of a static drawing of `r`, padded like the stage fits it. */
export const viewBox = (r: Rect) => {
  const p = padded(r);
  return [p.x, p.y, p.w, p.h].map((n) => +n.toFixed(3)).join(" ");
};

/**
 * Scale and offset that fit `r` (scene units, padded) centred inside `box`
 * (px): the same placement an <svg viewBox={viewBox(r)}> of that size gives,
 * so a static drawing and the stage line up exactly.
 */
export type Fit = { s: number; x: number; y: number };
export function fit(bounds: Rect, box: Rect): Fit {
  const r = padded(bounds);
  const s = Math.min(box.w / r.w, box.h / r.h);
  return {
    s,
    x: box.x + box.w / 2 - s * (r.x + r.w / 2),
    y: box.y + box.h / 2 - s * (r.y + r.h / 2),
  };
}
