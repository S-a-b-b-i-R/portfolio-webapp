/**
 * Mouse lens over the halftone portrait (hero option A, an agreed exception
 * to the transform/opacity rule; see DESIGN-BRIEF.md): the portrait's dots
 * are redrawn on a canvas; those near the pointer swell, and a small zoom
 * lens with a thin accent ring magnifies the dots right under it. It starts
 * over the figure, not the empty paper around it. The system cursor stays.
 *
 * Only started for a fine pointer with motion allowed (see HeroPortrait).
 * The static mask stays underneath and is hidden only once the canvas has
 * drawn, so nothing flashes and nothing is lost if this never runs. Redraws
 * happen only while the swell moves, and never while the portrait is off
 * screen.
 */

/** halftone-dots.png: one pixel per dot, red = light theme, green = dark. */
const DOTS_URL = "/portrait/halftone-dots.png";
const DOT_MAX = 0.6; // radius at 255, in cells (scripts/halftone.py)
const REACH = 0.24; // swell radius, as a share of the portrait's width
const SWELL = 0.5; // extra radius at the lens centre (0.5 = 1.5× the dot)
const CAP = 0.5; // swollen dots stop where they touch their neighbours
const LENS = 0.085; // zoom lens radius, as a share of the portrait's width
const ZOOM = 1.8; // magnification inside the zoom lens
const TICK = 8; // length of the four ticks on the lens ring, CSS px
const EASE = 0.18; // per frame, towards the pointer and the target strength

type Dots = { cols: number; rows: number; light: Uint8Array; dark: Uint8Array };
type Rect = [x0: number, y0: number, x1: number, y1: number];

function union(a?: Rect, b?: Rect): Rect | undefined {
  if (!a || !b) return a ?? b;
  return [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[2], b[2]),
    Math.max(a[3], b[3]),
  ];
}

let dotsPromise: Promise<Dots> | undefined;

function loadDots(): Promise<Dots> {
  dotsPromise ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { width: cols, height: rows } = img;
      const ctx = document.createElement("canvas").getContext("2d", {
        willReadFrequently: true,
      })!;
      ctx.canvas.width = cols;
      ctx.canvas.height = rows;
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, cols, rows).data;
      const light = new Uint8Array(cols * rows);
      const dark = new Uint8Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        light[i] = px[i * 4]!;
        dark[i] = px[i * 4 + 1]!;
      }
      resolve({ cols, rows, light, dark });
    };
    img.onerror = () => reject(new Error(`Could not load ${DOTS_URL}`));
    img.src = DOTS_URL;
  });
  return dotsPromise;
}

/**
 * Starts the lens on `host` (the portrait box, which holds `mask`, the static
 * dots, and `canvas`). Returns a function that stops it and restores the mask.
 */
export function startLens(
  host: HTMLElement,
  mask: HTMLElement,
  canvas: HTMLCanvasElement,
): () => void {
  let stopped = false;
  let frame = 0;
  let visible = false;
  let dots: Dots | undefined;
  const ctx = canvas.getContext("2d")!;
  // Pointer in portrait pixels, eased; the strength eases between 0 and 1.
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let strength = 0;
  let target = 0;
  let w = 0;
  let h = 0;
  // Canvas pixels per CSS pixel, per axis.
  let sx = 1;
  let sy = 1;
  let ink = "";
  let accent = "";
  let theme: "light" | "dark" = "light";
  // The patch the last frame swelled, so the next can put it back.
  let last: Rect | undefined;

  const readTheme = () => {
    // The dots are painted in the ink colour (the mask's background), and
    // the dark theme has its own dot sizes, like its own mask.
    ink = getComputedStyle(mask).backgroundColor;
    accent = getComputedStyle(mask).getPropertyValue("--color-accent").trim();
    theme =
      getComputedStyle(document.documentElement).colorScheme === "dark"
        ? "dark"
        : "light";
  };

  // The dots at rest, drawn once per size and theme. Every frame copies
  // from it pixel for pixel and draws only the swollen dots on top, so
  // outside the lens the canvas is exactly the static portrait. (Redrawing a
  // patch of dots instead comes out a shade different from the full drawing
  // where dots overlap, which showed as a pale box around the pointer.)
  const rest = document.createElement("canvas");
  const restCtx = rest.getContext("2d")!;

  /** Adds each dot to the current path of `path`, at `size(x, y, radius)`. */
  const trace = (
    path: CanvasRenderingContext2D,
    size: (x: number, y: number, rad: number) => number,
    [x0, y0, x1, y1]: Rect,
  ) => {
    if (!dots) return;
    const { cols, rows } = dots;
    const radii = dots[theme];
    const cell = w / cols;
    const unit = (cell * DOT_MAX) / 255;
    // Dots whose centre is within a cell or two of the area.
    const r0 = Math.max(0, Math.floor(y0 / cell) - 1);
    const r1 = Math.min(rows - 1, Math.ceil(y1 / cell) + 1);
    const c0 = Math.max(0, Math.floor(x0 / cell) - 2);
    const c1 = Math.min(cols - 1, Math.ceil(x1 / cell) + 1);
    for (let r = r0; r <= r1; r++) {
      const y = (r + 0.5) * cell;
      const shift = r % 2 ? 0.5 : 0; // offset rows, as in the mask
      for (let c = c0; c <= c1; c++) {
        const base = radii[r * cols + c]!;
        if (!base) continue;
        const x = (c + 0.5 + shift) * cell;
        const rad = size(x, y, base * unit);
        if (!rad) continue;
        path.moveTo(x + rad, y);
        path.arc(x, y, rad, 0, Math.PI * 2);
      }
    }
  };

  const resize = () => {
    const box = host.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    w = box.width;
    h = box.height;
    canvas.width = rest.width = Math.round(w * ratio);
    canvas.height = rest.height = Math.round(h * ratio);
    // The canvas's own scale (whole pixels), so copied patches line up.
    sx = canvas.width / w || ratio;
    sy = canvas.height / h || ratio;
    restCtx.setTransform(sx, 0, 0, sy, 0, 0);
    restCtx.fillStyle = ink;
    restCtx.beginPath();
    trace(restCtx, (_x, _y, rad) => rad, [0, 0, w, h]);
    restCtx.fill();
  };

  /** The patch the lens swells now (none at rest), padded by a cell. */
  const lensRect = (): Rect | undefined => {
    if (strength <= 0.001 || !dots) return undefined;
    // The swell or the lens ring and its ticks, whichever reaches further.
    const pad = Math.max(
      w * REACH + (w / dots.cols) * 1.5,
      w * LENS + TICK + 3,
    );
    return [ptr.x - pad, ptr.y - pad, ptr.x + pad, ptr.y + pad];
  };

  /** Puts back the dots at rest inside `area` (everywhere without one),
   * then draws the swollen ones. */
  const draw = (area?: Rect) => {
    if (!dots) return;
    // In canvas pixels, whole ones, so the copy is exact.
    const px = area
      ? [
          Math.max(0, Math.floor(area[0] * sx)),
          Math.max(0, Math.floor(area[1] * sy)),
          Math.min(canvas.width, Math.ceil(area[2] * sx)),
          Math.min(canvas.height, Math.ceil(area[3] * sy)),
        ]
      : [0, 0, canvas.width, canvas.height];
    const [X0, Y0, X1, Y1] = px as [number, number, number, number];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (X1 > X0 && Y1 > Y0) {
      ctx.clearRect(X0, Y0, X1 - X0, Y1 - Y0);
      ctx.drawImage(rest, X0, Y0, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
    }
    const lens = lensRect();
    if (!lens) return;
    // Swollen dots are only ever larger, so drawn over the ones at rest they
    // cover them.
    const reach = w * REACH;
    const cap = (w / dots.cols) * CAP;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.fillStyle = ink;
    ctx.beginPath();
    trace(
      ctx,
      (x, y, rad) => {
        const d = Math.hypot(x - ptr.x, y - ptr.y) / reach;
        if (d >= 1) return 0;
        const f = (1 - d * d) ** 2; // smooth bump, 1 at the centre
        const swollen = Math.min(rad * (1 + SWELL * strength * f), cap);
        return swollen > rad ? swollen : 0;
      },
      lens,
    );
    ctx.fill();

    // The zoom lens: it opens from the pointer as the strength rises, and
    // shows the dots at rest under it, magnified about the pointer.
    const open = 1 - (1 - strength) ** 3;
    const radius = w * LENS * open;
    if (radius < 0.5) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ptr.x, ptr.y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.clearRect(ptr.x - radius, ptr.y - radius, radius * 2, radius * 2);
    ctx.translate(ptr.x, ptr.y);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-ptr.x, -ptr.y);
    ctx.fillStyle = ink;
    ctx.beginPath();
    const half = radius / ZOOM; // the patch of portrait the lens shows
    trace(ctx, (_x, _y, rad) => rad, [
      ptr.x - half,
      ptr.y - half,
      ptr.x + half,
      ptr.y + half,
    ]);
    ctx.fill();
    ctx.restore();

    // A thin accent ring with four ticks marks the lens.
    ctx.globalAlpha = strength;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ptr.x, ptr.y, radius, 0, Math.PI * 2);
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const) {
      ctx.moveTo(ptr.x + dx * radius, ptr.y + dy * radius);
      ctx.lineTo(ptr.x + dx * (radius + TICK), ptr.y + dy * (radius + TICK));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  /** Whether (x, y) is over the figure: a dot there or right next to it. */
  const onFigure = (x: number, y: number) => {
    if (!dots) return false;
    const { cols, rows, light, dark } = dots;
    const cell = w / cols;
    const r = Math.floor(y / cell);
    const c = Math.floor(x / cell - (r % 2 ? 0.5 : 0));
    for (let i = r - 1; i <= r + 1; i++) {
      if (i < 0 || i >= rows) continue;
      for (let j = c - 1; j <= c + 1; j++) {
        if (j < 0 || j >= cols) continue;
        if (light[i * cols + j] || dark[i * cols + j]) return true;
      }
    }
    return false;
  };

  const tick = () => {
    frame = 0;
    ptr.x += (ptr.tx - ptr.x) * EASE;
    ptr.y += (ptr.ty - ptr.y) * EASE;
    strength += (target - strength) * EASE;
    const moving =
      Math.abs(ptr.tx - ptr.x) > 0.3 ||
      Math.abs(ptr.ty - ptr.y) > 0.3 ||
      Math.abs(target - strength) > 0.002;
    if (!moving) {
      ptr.x = ptr.tx;
      ptr.y = ptr.ty;
      strength = target;
    }
    // Only the patch the lens covered last frame and covers now.
    const now = lensRect();
    const area = union(last, now);
    if (area) draw(area);
    last = now;
    if (moving) schedule();
  };

  const schedule = () => {
    if (!frame && visible && !stopped) frame = requestAnimationFrame(tick);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const box = host.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    // Over the figure, even through the name set over it; not over the
    // empty paper around it.
    const near = x >= 0 && y >= 0 && x < w && y < h && onFigure(x, y);
    if (!near && target === 0 && strength === 0) return; // far, and at rest
    if (near && target === 0) {
      // Start where the pointer comes in, not from the last spot.
      ptr.x = x;
      ptr.y = y;
    }
    ptr.tx = x;
    ptr.ty = y;
    target = near ? 1 : 0;
    schedule();
  };

  const onLeave = () => {
    target = 0;
    schedule();
  };

  const redraw = () => {
    readTheme();
    resize();
    draw();
  };

  const seen = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = 0;
      strength = target = 0;
      last = undefined;
      draw();
    }
  });
  const sized = new ResizeObserver(redraw);
  const themed = new MutationObserver(redraw);
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");

  loadDots()
    .then((d) => {
      if (stopped) return;
      dots = d;
      redraw();
      // Swap only after the canvas holds the same dots.
      canvas.style.visibility = "visible";
      mask.style.visibility = "hidden";
      seen.observe(host);
      sized.observe(host);
      themed.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
      scheme.addEventListener("change", redraw);
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    })
    .catch(() => {
      // The static portrait stays; the lens is an extra.
    });

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    seen.disconnect();
    sized.disconnect();
    themed.disconnect();
    scheme.removeEventListener("change", redraw);
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    canvas.style.visibility = "";
    mask.style.visibility = "";
  };
}
