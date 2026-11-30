// GSAP, registered once. Import gsap and its plugins from here, never from
// "gsap" directly, so every animation gets the same defaults.
//
// House rules (DESIGN-BRIEF.md): transform and opacity (plus clip-path) only;
// nothing runs under prefers-reduced-motion; native scroll drives scroll
// effects (ScrollTrigger scrubs, no smooth-scroll takeover); and the page is
// complete without any animation, so motion only ever starts from, or
// returns to, the visible state.
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
}

/** Exponential ease-out: fast start, long soft landing. */
export const EASE = "expo.out";
gsap.defaults({ ease: EASE, duration: 0.9 });

/** Use with gsap.matchMedia(): animations go inside this condition only. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
