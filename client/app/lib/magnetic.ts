import { useRef } from "react";

import { gsap, MOTION_OK, useGSAP } from "~/lib/motion";

/**
 * A button that leans toward a mouse pointer while it's over it (a few
 * pixels, transform only). Mouse and trackpad only, never with reduced
 * motion; it springs back when the pointer leaves.
 */
export function useMagnetic<T extends HTMLElement>(strength = 0.25) {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(`${MOTION_OK} and (pointer: fine)`, () => {
        const el = ref.current;
        if (!el) return;
        const ease = { duration: 0.6, ease: "power3.out" };
        const x = gsap.quickTo(el, "x", ease);
        const y = gsap.quickTo(el, "y", ease);
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          x((e.clientX - (r.left + r.width / 2)) * strength);
          y((e.clientY - (r.top + r.height / 2)) * strength * 1.4);
        };
        const leave = () => {
          x(0);
          y(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
          gsap.set(el, { clearProps: "transform" });
        };
      });
    },
    { scope: ref },
  );

  return ref;
}
