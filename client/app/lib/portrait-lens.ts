/**
 * Mouse lens over the halftone portrait (hero option A, an agreed exception
 * to the transform/opacity rule; see DESIGN-BRIEF.md): the portrait's dots
 * are redrawn on a canvas, and those near the pointer swell.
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
const REACH = 0.24; // lens radius, as a share of the portrait's width
const SWELL = 0.5; // extra radius at the lens centre (0.5 = 1.5× the dot)
const CAP = 0.5; // swollen dots stop where they touch their neighbours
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
  let ink = "";
  let theme: "light" | "dark" = "light";
  // The patch the last frame swelled, so the next can put it back.
  let last: Rect | undefined;

  const readTheme = () => {
    // The dots are painted in the ink colour (the mask's background), and
    // the dark theme has its own dot sizes, like its own mask.
    ink = getComputedStyle(mask).backgroundColor;
    theme =
      getComputedStyle(document.documentElement).colorScheme === "dark"
        ? "dark"
        : "light";
  };

  const resize = () => {
    const box = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = box.width;
    h = box.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /** The patch the lens swells now (none at rest), padded by a cell. */
  const lensRect = (): Rect | undefined => {
    if (strength <= 0.001 || !dots) return undefined;
    const pad = w * REACH + (w / dots.cols) * 1.5;
    return [ptr.x - pad, ptr.y - pad, ptr.x + pad, ptr.y + pad];
  };

  /** Redraws the dots inside `area` (all of them without one). */
  const draw = (area?: Rect) => {
    if (!dots) return;
    const { cols, rows } = dots;
    const radii = dots[theme];
    const cell = w / cols;
    const reach = w * REACH;
    const unit = (cell * DOT_MAX) / 255;
    const cap = cell * CAP;
    const [x0, y0, x1, y1] = area ?? [0, 0, w, h];
    // Dots whose centre is within a cell of the area can reach into it.
    const r0 = Math.max(0, Math.floor(y0 / cell) - 1);
    const r1 = Math.min(rows - 1, Math.ceil(y1 / cell) + 1);
    const c0 = Math.max(0, Math.floor(x0 / cell) - 2);
    const c1 = Math.min(cols - 1, Math.ceil(x1 / cell) + 1);
    ctx.save();
    if (area) {
      ctx.beginPath();
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.clip();
    }
    ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (let r = r0; r <= r1; r++) {
      const y = (r + 0.5) * cell;
      const shift = r % 2 ? 0.5 : 0; // offset rows, as in the mask
      for (let c = c0; c <= c1; c++) {
        const base = radii[r * cols + c]!;
        if (!base) continue;
        const x = (c + 0.5 + shift) * cell;
        let rad = base * unit;
        if (strength > 0.001) {
          const d = Math.hypot(x - ptr.x, y - ptr.y) / reach;
          if (d < 1) {
            const f = (1 - d * d) ** 2; // smooth bump, 1 at the centre
            rad = Math.max(
              rad,
              Math.min(rad * (1 + SWELL * strength * f), cap),
            );
          }
        }
        ctx.moveTo(x + rad, y);
        ctx.arc(x, y, rad, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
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
    // Near or over the portrait, even through the name set over it.
    const margin = w * REACH * 0.5;
    const near = x > -margin && y > -margin && x < w + margin && y < h + margin;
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
