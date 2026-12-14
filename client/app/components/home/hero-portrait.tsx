import { useEffect, useRef } from "react";

import { MOTION_OK } from "~/lib/motion";

/** The lens needs a mouse or pen, and motion allowed. */
const LENS_OK = `${MOTION_OK} and (hover: hover) and (pointer: fine)`;

/**
 * Hero option B: a halftone portrait in ink dots. The dots are an image mask
 * over the ink colour (`.halftone` in app.css), one mask per theme, made once
 * from a photo by scripts/halftone.py; the photo itself is not in the repo.
 *
 * Option A, `lens`: the dots near the pointer swell (lib/portrait-lens.ts,
 * loaded only when it can run). Without it, on touch screens and with reduced
 * motion, the static portrait is all there is.
 */
export function HeroPortrait({
  lens = false,
  shownFrom,
  className = "",
}: {
  lens?: boolean;
  /** Media query for where the portrait is shown; the lens loads only there. */
  shownFrom?: string;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mask = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!lens) return;
    const query = window.matchMedia(
      shownFrom ? `${LENS_OK} and ${shownFrom}` : LENS_OK,
    );
    let stop: (() => void) | undefined;
    let cancelled = false;

    const update = () => {
      stop?.();
      stop = undefined;
      if (!query.matches) return;
      void import("~/lib/portrait-lens").then(({ startLens }) => {
        if (cancelled || !query.matches || stop) return;
        stop = startLens(host.current!, mask.current!, canvas.current!);
      });
    };

    update();
    query.addEventListener("change", update);
    return () => {
      cancelled = true;
      query.removeEventListener("change", update);
      stop?.();
    };
  }, [lens, shownFrom]);

  return (
    <div
      ref={host}
      role="img"
      aria-label="Portrait of Sabbir Ahmed"
      className={`relative aspect-[4/5] ${className}`}
    >
      <div ref={mask} className="halftone absolute inset-0" />
      {lens && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="invisible absolute inset-0 size-full"
        />
      )}
    </div>
  );
}
