import { useId, useRef } from "react";

import { gsap, MOTION_OK, useGSAP } from "~/lib/motion";

// One wave every 80px at any width: a repeating SVG pattern, not a stretched
// path, so phones get fewer waves rather than tighter ones.
const W = 80;
const H = 12;
const WAVE = `M0 ${H / 2} Q${W / 4} 0 ${W / 2} ${H / 2} T${W} ${H / 2}`;

/**
 * A hairline accent wave that draws itself left to right the first time it
 * scrolls into view: the wave sits in a window that slides open (two
 * opposite translates, so only transform animates). Decorative
 * (aria-hidden); fully drawn under reduced motion or without JavaScript.
 */
export function DrawWave({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const win = ref.current?.firstElementChild ?? null;
        const wave = win?.firstElementChild ?? null;
        gsap
          .timeline({
            defaults: { duration: 2, ease: "power2.out" },
            scrollTrigger: {
              trigger: ref.current,
              start: "top 92%",
              once: true,
            },
          })
          .from(win, { xPercent: -100 })
          .from(wave, { xPercent: 100 }, 0);
      });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`overflow-hidden ${className}`}
    >
      <div>
        <svg className="block h-3 w-full text-accent">
          <defs>
            <pattern id={id} width={W} height={H} patternUnits="userSpaceOnUse">
              <path d={WAVE} fill="none" stroke="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height={H} fill={`url(#${id})`} />
        </svg>
      </div>
    </div>
  );
}
