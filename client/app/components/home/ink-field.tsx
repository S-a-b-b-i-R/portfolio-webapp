import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MOTION_OK } from "~/lib/motion";

/** The field needs a mouse or pen, and motion allowed. */
const FIELD_OK = `${MOTION_OK} and (hover: hover) and (pointer: fine)`;

/**
 * Ink filings behind the hero (lib/ink-field.ts): a faint dot grid from the
 * rule under the navigation to the next section, which turns into hairlines
 * around the pointer. The canvas is put at page level, behind
 * everything, and takes no pointer events. Loaded only for a mouse or pen
 * with motion allowed; touch screens, reduced motion and no-JS visitors get
 * the plain paper.
 */
export function InkField({ children }: { children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(FIELD_OK);
    const update = () => setOn(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!on) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void import("~/lib/ink-field").then(({ startInkField }) => {
      if (cancelled || !host.current || !canvas.current) return;
      stop = startInkField(host.current, canvas.current);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [on]);

  return (
    <div ref={host}>
      {children}
      {on &&
        createPortal(
          <canvas
            ref={canvas}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 -z-10 w-full opacity-0 transition-opacity duration-700 ease-out data-ready:opacity-100"
          />,
          document.body,
        )}
    </div>
  );
}
