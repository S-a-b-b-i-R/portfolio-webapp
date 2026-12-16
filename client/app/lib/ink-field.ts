/**
 * Ink filings behind the home hero (an agreed exception to the
 * transform/opacity rule, like the portrait lens; see DESIGN-BRIEF.md).
 *
 * A fixed grid of ink dots, faint like dotted paper, across the hero: from
 * the rule under the navigation (the top of `data-ink-start`) to the edge of
 * the next section (the hero's bottom). Around the pointer they stretch into
 * hairlines that point away from it, strongest in a ring a little way out
 * (quiet right under the pointer, so it never covers what's being pointed
 * at); the strongest few on open paper turn clay. The pointer is followed
 * with a short lag, and the field settles back to dots when it leaves.
 *
 * The canvas sits at page level behind everything (z-index -1 on <body>, whose
 * background is the page's), so text and filled shapes always paint over it.
 * Inside `data-ink-quiet` areas, dots are quieter behind display type and
 * left out behind smaller text, links and buttons, so they never cross what
 * has to be read; they're also left out over
 * `data-ink-off` boxes, and cut around the portrait's own outline (its dot
 * mask, closed up and filled). Inside `data-ink-hush` areas (the metadata
 * strip) every dot stays faint and ink, so the data row stays easy to scan.
 *
 * Nothing moves on its own: frames are drawn only while the pointer moves
 * or the field is settling, and never while it's scrolled away.
 * Only started for a mouse or pen with motion allowed (see InkField).
 */

const GAP = 24; // grid spacing, CSS px
const RING = 110; // radius of the strongest ring, CSS px
const REACH = 230; // no effect beyond this distance
const LONG = 14; // dash length at full strength, CSS px
const REST_ALPHA = 0.16; // dots at rest
const FULL_ALPHA = 0.85; // dashes at full strength
const CLAY_FROM = 0.85; // strength a dash needs to be a clay candidate
const CLAY_MAX = 8; // only the strongest few candidates turn clay
const QUIET = 0.45; // alpha multiplier behind display type
const SMALL = 28; // text below this size (CSS px) gets clear paper
const PAD = 8; // clearance around quiet text and off boxes, CSS px
const FOLLOW = 0.16; // share of the way to the pointer per 60 Hz frame
const FADE = 0.08; // share of the way to full or no strength per 60 Hz frame
const CELL = 4; // portrait outline resolution, CSS px
const HUG = 10; // clearance around the portrait's outline, CSS px
const SOFT = 72; // with `data-ink-soft`, the fade-in at the top and bottom, CSS px

type Box = [x0: number, y0: number, x1: number, y1: number];
/** The portrait's outline: a coarse grid over its box, 1 = figure. */
type Shape = { box: Box; cols: number; rows: number; cells: Uint8Array };

/** 0 at the edges, 1 at RING: a soft bump, quiet at the centre. */
function strength(d: number) {
  if (d >= REACH) return 0;
  const t = d < RING ? d / RING : 1 - (d - RING) / (REACH - RING);
  const s = Math.max(0, t);
  return s * s * (3 - 2 * s); // smoothstep
}

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string) {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

/**
 * The figure inside a `.halftone` element: its mask image placed as the CSS
 * does (centred, contained), grown by HUG so the gaps between dots close,
 * then filled: every cell the outside paper can't reach is figure.
 */
function outline(el: HTMLElement, img: HTMLImageElement, box: Box): Shape {
  const r = el.getBoundingClientRect();
  const cols = Math.max(1, Math.ceil(r.width / CELL));
  const rows = Math.max(1, Math.ceil(r.height / CELL));
  const ctx = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  ctx.canvas.width = cols;
  ctx.canvas.height = rows;
  const scale = Math.min(cols / img.width, rows / img.height);
  const iw = img.width * scale;
  const ih = img.height * scale;
  const ix = (cols - iw) / 2;
  const iy = (rows - ih) / 2;
  // Grow the dots by drawing the mask again around a circle of radius HUG.
  const grow = HUG / CELL;
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2;
    for (const k of [0.5, 1]) {
      ctx.drawImage(
        img,
        ix + Math.cos(t) * grow * k,
        iy + Math.sin(t) * grow * k,
        iw,
        ih,
      );
    }
  }
  const px = ctx.getImageData(0, 0, cols, rows).data;
  const solid = new Uint8Array(cols * rows);
  for (let i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3]! > 24 ? 1 : 0;
  // Flood the paper in from the edges; what it can't reach is the figure.
  const outside = new Uint8Array(cols * rows);
  const stack: number[] = [];
  const push = (c: number, rr: number) => {
    if (c < 0 || rr < 0 || c >= cols || rr >= rows) return;
    const i = rr * cols + c;
    if (outside[i] || solid[i]) return;
    outside[i] = 1;
    stack.push(i);
  };
  for (let c = 0; c < cols; c++) {
    push(c, 0);
    push(c, rows - 1);
  }
  for (let rr = 0; rr < rows; rr++) {
    push(0, rr);
    push(cols - 1, rr);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const c = i % cols;
    const rr = (i - c) / cols;
    push(c + 1, rr);
    push(c - 1, rr);
    push(c, rr + 1);
    push(c, rr - 1);
  }
  const cells = new Uint8Array(cols * rows);
  for (let i = 0; i < cells.length; i++) cells[i] = outside[i] ? 0 : 1;
  return { box, cols, rows, cells };
}

export function startInkField(host: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  let w = 0;
  let top = 0; // the field's top and bottom, page coordinates
  let h = 0;
  let dpr = 1;
  let quiet: Box[] = [];
  let off: Box[] = [];
  let clear: Box[] = [];
  let hush: Box[] = [];
  let shapes: Shape[] = [];
  let ink = "";
  let clay = "";

  // Pointer (viewport), target and followed position (page), strength.
  let cx = 0;
  let cy = 0;
  let tx = 0;
  let ty = 0;
  let px = 0;
  let py = 0;
  let inside = false;
  let amount = 0;
  let frame = 0;
  let visible = true;

  /** Page-coordinate boxes. */
  const page = (r: DOMRect, pad: number): Box => [
    r.left + scrollX - pad,
    r.top + scrollY - pad,
    r.right + scrollX + pad,
    r.bottom + scrollY + pad,
  ];

  // Quiet areas follow the text's own lines (each text node's client rects),
  // not block boxes, which run a column's full width; links and buttons
  // count edge to edge.
  const range = document.createRange();
  const readText = () => {
    const big: DOMRect[] = [];
    const small: DOMRect[] = [];
    // A soft field keeps all its own text quiet; the hero marks its parts.
    const parts = [...host.querySelectorAll<HTMLElement>("[data-ink-quiet]")];
    if (host.hasAttribute("data-ink-soft")) parts.push(host);
    for (const el of parts) {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent?.trim() || !n.parentElement) continue;
        range.selectNodeContents(n);
        const size = parseFloat(getComputedStyle(n.parentElement).fontSize);
        (size < SMALL ? small : big).push(...range.getClientRects());
      }
      for (const c of el.querySelectorAll("a, button"))
        small.push(c.getBoundingClientRect());
    }
    const boxes = (rs: DOMRect[]) =>
      rs.filter((r) => r.width > 0).map((r) => page(r, PAD));
    quiet = boxes(big);
    clear = boxes(small);
  };
  const offBoxes = (): Box[] =>
    [...host.querySelectorAll<HTMLElement>("[data-ink-off]")]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => page(r, PAD));

  const within = (boxes: Box[], x: number, y: number) =>
    boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const inShape = (x: number, y: number) =>
    shapes.some(({ box: [x0, y0], cols, rows, cells }) => {
      const c = Math.floor((x - x0) / CELL);
      const r = Math.floor((y - y0) / CELL);
      return c >= 0 && r >= 0 && c < cols && r < rows && cells[r * cols + c];
    });

  // The portrait's outline, worked out once its mask has loaded (again for
  // the other theme's mask, and on resize).
  let shapeToken = 0;
  const readShapes = () => {
    const token = ++shapeToken;
    const els = [...host.querySelectorAll<HTMLElement>(".halftone")].filter(
      (el) => el.getBoundingClientRect().width > 0,
    );
    if (!els.length) {
      shapes = [];
      return;
    }
    const url = getComputedStyle(els[0]!)
      .getPropertyValue("--halftone")
      .match(/url\(["']?([^"')]+)/)?.[1];
    if (!url) return;
    void loadImage(url).then((img) => {
      if (token !== shapeToken) return;
      shapes = els.map((el) =>
        outline(el, img, page(el.getBoundingClientRect(), 0)),
      );
      layout();
      draw();
    });
  };

  const readColours = () => {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue("--color-ink").trim();
    clay = css.getPropertyValue("--color-accent").trim();
  };

  const measure = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = document.documentElement.clientWidth;
    const start = host.querySelector("[data-ink-start]") ?? host;
    top = Math.round(start.getBoundingClientRect().top + scrollY);
    h = Math.round(host.getBoundingClientRect().bottom + scrollY);
    canvas.style.top = `${top}px`;
    canvas.style.height = `${h - top}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round((h - top) * dpr);
    readText();
    off = offBoxes();
    hush = [...host.querySelectorAll<HTMLElement>("[data-ink-hush]")].map(
      (el) => page(el.getBoundingClientRect(), 0),
    );
    layout();
    readShapes();
  };

  // The grid, worked out once per layout: each dot's position, its alpha
  // scale (quieter behind text) and whether it may turn
  // clay. Dots over the portrait and off boxes are left out.
  let dots = new Float32Array(0);
  let strengths = new Float32Array(0);
  const layout = () => {
    const out: number[] = [];
    // Centre the grid, so the margins match on both sides.
    const ox = (w % GAP) / 2 + GAP / 2;
    // A soft field (away from the hero, with no rule to stop at) fades in
    // and out at its top and bottom instead of ending on a hard line.
    const soft = host.hasAttribute("data-ink-soft");
    for (let y = top + GAP / 2; y < h; y += GAP) {
      const edge = soft ? Math.min(1, (y - top) / SOFT, (h - y) / SOFT) : 1;
      for (let x = ox; x < w; x += GAP) {
        if (within(off, x, y) || within(clear, x, y) || inShape(x, y)) continue;
        const hushed = within(quiet, x, y) || within(hush, x, y);
        out.push(
          x,
          y,
          (hushed ? QUIET : 1) * edge,
          hushed || edge < 0.9 ? 0 : 1,
        );
      }
    }
    dots = Float32Array.from(out);
  };

  const draw = () => {
    // Page coordinates, shifted so the field's top is the canvas's top.
    ctx.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
    ctx.clearRect(0, top, w, h - top);
    ctx.lineCap = "round";
    ctx.lineWidth = 1.1;
    // Each dot's strength, then the bar for clay: the CLAY_MAX-th strongest
    // candidate on open paper (never behind text), so only a few turn clay.
    const n = dots.length / 4;
    if (strengths.length < n) strengths = new Float32Array(n);
    const candidates: number[] = [];
    for (let j = 0; j < n; j++) {
      const s =
        amount * strength(Math.hypot(dots[j * 4]! - px, dots[j * 4 + 1]! - py));
      strengths[j] = s;
      if (s > CLAY_FROM && dots[j * 4 + 3]) candidates.push(s);
    }
    candidates.sort((a, b) => b - a);
    const bar =
      candidates.length > CLAY_MAX ? candidates[CLAY_MAX - 1]! : CLAY_FROM;
    for (let i = 0; i < dots.length; i += 4) {
      const x = dots[i]!;
      const y = dots[i + 1]!;
      const dx = x - px;
      const dy = y - py;
      const d = Math.hypot(dx, dy);
      const s = strengths[i / 4]!;
      ctx.globalAlpha =
        (REST_ALPHA + (FULL_ALPHA - REST_ALPHA) * s) * dots[i + 2]!;
      ctx.strokeStyle = s >= bar && s > CLAY_FROM && dots[i + 3] ? clay : ink;
      // A dot at rest (a zero-length round-capped line), a dash pointing
      // away from the pointer as the strength rises.
      const half = (LONG * s) / 2;
      const ux = d > 0 ? dx / d : 0;
      const uy = d > 0 ? dy / d : 0;
      ctx.beginPath();
      ctx.moveTo(x - ux * half, y - uy * half);
      ctx.lineTo(x + ux * half + 0.01, y + uy * half);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  // Easing by elapsed time, so the lag is the same at 60, 120 or 144 Hz.
  let last = 0;
  const tick = (now: number) => {
    frame = 0;
    const steps = last ? Math.min((now - last) / (1000 / 60), 4) : 1;
    last = now;
    const follow = 1 - Math.pow(1 - FOLLOW, steps);
    const fade = 1 - Math.pow(1 - FADE, steps);
    px += (tx - px) * follow;
    py += (ty - py) * follow;
    amount += ((inside ? 1 : 0) - amount) * fade;
    const settled =
      Math.abs(tx - px) < 0.3 &&
      Math.abs(ty - py) < 0.3 &&
      Math.abs((inside ? 1 : 0) - amount) < 0.003;
    if (settled) amount = inside ? 1 : 0;
    draw();
    if (settled) last = 0;
    else schedule();
  };
  const schedule = () => {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  };

  /** Aim at the pointer, in page coordinates; in or out of the field. */
  const aim = () => {
    tx = cx + scrollX;
    ty = cy + scrollY;
    const now = ty >= top && ty < h;
    // Entering: start from the pointer rather than sweeping in from the
    // last place it left, with fresh text positions (fonts, the intro).
    if (now && !inside && amount === 0) {
      px = tx;
      py = ty;
      readText();
      layout();
    }
    inside = now;
    schedule();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    cx = e.clientX;
    cy = e.clientY;
    aim();
  };
  const onScroll = () => {
    if (inside || amount > 0) aim();
  };
  const onLeave = () => {
    inside = false;
    schedule();
  };

  const resize = new ResizeObserver(() => {
    measure();
    draw();
  });
  resize.observe(host);
  resize.observe(document.documentElement);

  const seen = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) schedule();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  });
  seen.observe(canvas);

  // Theme switches change the colours and the portrait's mask.
  const theme = new MutationObserver(() => {
    readColours();
    readShapes();
    draw();
  });
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  readColours();
  measure();
  draw();
  canvas.dataset.ready = "";

  return () => {
    if (frame) cancelAnimationFrame(frame);
    shapeToken++;
    resize.disconnect();
    seen.disconnect();
    theme.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", onScroll);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    delete canvas.dataset.ready;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}
