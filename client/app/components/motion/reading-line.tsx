import { useRef } from "react";

import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

/**
 * Long-form text with a hairline down its left margin that fills in the
 * accent as you read, and a marker at each section heading (h2) that lights
 * up once you reach it (gets data-passed). Under reduced motion the line is
 * static; the markers still change colour (no movement involved).
 */
export function ReadingLine({
  children,
  markers = "h2",
  className = "",
}: {
  children: React.ReactNode;
  /** Selector for the elements that get data-passed, e.g. timeline items. */
  markers?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      for (const h of el.querySelectorAll(markers)) {
        ScrollTrigger.create({
          trigger: h,
          start: "top 65%",
          onEnter: () => h.setAttribute("data-passed", ""),
          onLeaveBack: () => h.removeAttribute("data-passed"),
        });
      }
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          fill.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top 65%",
              end: "bottom 65%",
              scrub: true,
            },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`reading-line relative ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-y-0 -left-3 w-px bg-rule sm:-left-5"
      >
        <div
          ref={fill}
          className="size-full origin-top bg-accent motion-reduce:hidden"
        />
      </div>
      {children}
    </div>
  );
}
