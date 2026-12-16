// One business as an isometric production line, in flow order: an order
// comes in at the counter, stock is checked in the warehouse, the desk
// approves it, dispatch sends it out. Geometry only, in isometric units;
// drawing.tsx draws it in each state of the story (business-story.tsx).

export type P3 = [x: number, y: number, z: number];
/** x, y, z, width (x), depth (y), height (z); "paper" boxes never turn clay. */
export type Box = [number, number, number, number, number, number, "paper"?];

const C = Math.cos(Math.PI / 6);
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

/** A solid: boxes (back to front) and the ink marks drawn on them. */
export type Solid = { boxes: Box[]; marks?: string[] };

export type Station = {
  label: string;
  /** Where the parcel stops on the route for it (x). */
  stop: number;
  /** Where its label sits (the top of the station). */
  labelAt: P3;
  body: Solid;
  /** A small screen on a post, in front: shown once there is a system. */
  screen: Solid;
};

export const ROUTE_Y = 7.4;
export const ROUTE_START = 0.4;
export const ROUTE_END = 37.6;

const screen = (x: number, y: number): Solid => ({
  boxes: [
    [x, y, 0, 0.22, 0.22, 1.5, "paper"],
    [x - 0.45, y, 1.5, 1.1, 0.14, 0.75],
  ],
});

export const COUNTER: Station = {
  label: "Order in",
  stop: 4.2,
  labelAt: [4.2, 1.5, 4.2],
  body: {
    boxes: [
      [1.4, 1.5, 0, 5.6, 2.8, 2.2],
      [1.9, 2, 2.2, 1.4, 1.3, 0.7, "paper"],
      [4.4, 2.1, 2.2, 1.8, 1.5, 0.6, "paper"],
      [4.7, 2.25, 2.8, 1.2, 0.16, 1, "paper"],
    ],
    marks: [
      line([4.6, 2.9, 2.8], [6, 2.9, 2.8]),
      line([4.6, 3.3, 2.8], [6, 3.3, 2.8]),
    ],
  },
  screen: screen(7.4, 5.4),
};

export const WAREHOUSE: Station = {
  label: "Stock check",
  stop: 13,
  labelAt: [13, 1, 6.6],
  body: {
    boxes: [
      [10, 1, 0, 6, 5, 0.4, "paper"],
      [10.3, 1.3, 0.4, 2.6, 2.3, 2.4],
      [13.1, 1.3, 0.4, 2.6, 2.3, 2.4],
      [10.3, 3.7, 0.4, 2.6, 2.3, 2.4],
      [13.1, 3.7, 0.4, 2.6, 2.3, 2.4],
    ],
    marks: [
      line([10.3, 4.85, 2.8], [12.9, 4.85, 2.8]),
      line([13.1, 4.85, 2.8], [15.7, 4.85, 2.8]),
    ],
  },
  screen: screen(16.6, 5.6),
};
/** The crate on top: it lifts when the order's stock is found. */
export const CRATE: Solid = {
  boxes: [[11.6, 2.4, 2.8, 2.6, 2.3, 2.4]],
  marks: [line([11.6, 3.55, 5.2], [14.2, 3.55, 5.2])],
};

export const DESK: Station = {
  label: "Approval",
  stop: 24,
  labelAt: [24, 2, 4.6],
  body: {
    boxes: [
      [21.2, 2.2, 0, 0.35, 0.35, 2],
      [25.6, 2.2, 0, 0.35, 0.35, 2],
      [21.2, 4.8, 0, 0.35, 0.35, 2],
      [25.6, 4.8, 0, 0.35, 0.35, 2],
      [21, 2, 2, 5, 3.2, 0.35],
    ],
  },
  screen: screen(26.6, 5.7),
};
/** The paper pile on the desk, sheet by sheet (bottom first). */
export const SHEETS: Box[] = Array.from({ length: 9 }, (_, k): Box => [
  21.7 + (k % 3) * 0.06,
  2.5 + (k % 2) * 0.08,
  2.35 + k * 0.16,
  2.3,
  1.7,
  0.16,
  "paper",
]);
/** The tick on the one document left once there is a system. */
export const TICK = line([22.3, 3.4, 2.52], [22.7, 3.8, 2.52], [23.4, 3, 2.52]);
/** The stamp: it comes down on its own once approvals follow rules. */
export const STAMP: Solid = {
  boxes: [
    [24.6, 2.9, 2.35, 0.8, 0.8, 0.35],
    [24.85, 3.15, 2.7, 0.3, 0.3, 0.8],
  ],
};

export const TRUCK: Station = {
  label: "Dispatch",
  stop: 33.6,
  labelAt: [33, 1.8, 4.8],
  body: {
    boxes: [
      [30.8, 4.1, 0, 1, 0.4, 0.8, "paper"],
      [34, 4.1, 0, 1, 0.4, 0.8, "paper"],
      [30.4, 1.8, 0.4, 4.5, 2.6, 2.8, "paper"],
      [34.9, 1.9, 0.4, 1.8, 2.4, 1.9],
      [35.6, 2.2, 2.3, 1, 1.8, 0.05, "paper"],
    ],
    marks: [line([31.4, 4.4, 1.6], [34, 4.4, 1.6])],
  },
  screen: screen(29.2, 5.6),
};

export const STATIONS = [COUNTER, WAREHOUSE, DESK, TRUCK];

/** The floor slab the line stands on. */
export const FLOOR: Box = [0, 0, -0.4, 38, 9, 0.4];

/** Orders stuck in front of the desk (the problem). */
export const QUEUE: number[] = [16.9, 18.2, 19.5, 20.8];
/** A parcel: centred on its spot on the route. */
export const PARCEL: Box = [-0.45, -0.45, 0, 0.9, 0.9, 0.75];
export const parcelAt = (x: number) => {
  const [px, py] = proj([x, ROUTE_Y, 0]);
  return `translate(${px.toFixed(3)} ${py.toFixed(3)})`;
};
/** Projected offset of moving `dx` along the route (x axis). */
export const alongX = (dx: number) => proj([dx, 0, 0]);

/** The bottleneck, circled on the floor round the desk. */
export const CIRCLE = (() => {
  const [cx, cy, r] = [23.6, 4.4, 4.6];
  const n = 48;
  const ps: P3[] = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), 0];
  });
  return poly(ps);
})();
export const CIRCLE_NOTE: P3 = [25.5, 9.6, 0];
export const DESK_CENTRE = proj([23.6, 4.4, 1.5]);

/** The system: one clay line along the route, joining every stop. */
export const SYSTEM = STATIONS.slice(1).map((s, i) =>
  line([STATIONS[i]!.stop, ROUTE_Y, 0], [s.stop, ROUTE_Y, 0]),
);
/** Hand-off arrows on the route between stops (analysis). */
export const ARROWS = STATIONS.slice(1).map((s, i) => {
  const x = (STATIONS[i]!.stop + s.stop) / 2;
  return line(
    [x - 0.5, ROUTE_Y - 0.5, 0],
    [x, ROUTE_Y, 0],
    [x - 0.5, ROUTE_Y + 0.5, 0],
  );
});
export const ROUTE = line([ROUTE_START, ROUTE_Y, 0], [ROUTE_END, ROUTE_Y, 0]);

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
const ALL = bounds([
  FLOOR,
  ...STATIONS.flatMap((s) => [...s.body.boxes, ...s.screen.boxes]),
  ...CRATE.boxes,
  ...SHEETS,
]);
/** The drawing's viewBox: everything, with room for the labels on top. */
export const VIEWBOX = [ALL.x - 1, ALL.y - 3, ALL.w + 2, ALL.h + 5.5]
  .map((n) => +n.toFixed(3))
  .join(" ");
