import { useRef } from "react";

import { gsap, MOTION_OK, useGSAP } from "~/lib/motion";

type Props = {
  className?: string;
  /** Accent instead of the quiet rule colour. */
  accent?: boolean;
};

/**
 * A hairline that draws itself left to right the first time it scrolls into
 * view. Decorative (aria-hidden); static and fully drawn under reduced motion
 * or without JavaScript.
 */
export function DrawRule({ className = "", accent }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(ref.current, {
          scaleX: 0,
          transformOrigin: "0% 50%",
          duration: 1.6,
          scrollTrigger: { trigger: ref.current, start: "top 95%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`h-px ${accent ? "bg-accent" : "bg-rule"} ${className}`}
    />
  );
}
