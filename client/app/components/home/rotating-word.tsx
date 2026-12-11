import { useRef } from "react";

import { introPending } from "~/lib/intro";
import { gsap, MOTION_OK, useGSAP } from "~/lib/motion";

// "I build software for inventory / point of sale / approvals / the whole
// business." The last word is what the prerendered page shows, so the cycle
// starts and ends there and only ever leaves the visible state briefly. It
// runs once (under 5 s, WCAG 2.2.2) when the hero first shows and then
// stays put; with reduced motion or without JavaScript it never moves.
// Screen readers get the whole sentence once, from the sr-only text.

const WORDS = ["inventory", "point of sale", "approvals"];
const LAST = "the whole business";

/**
 * Fired on window each time the word changes, with the index of the new word
 * in WORDS, or WORD_COUNT for "the whole business". The hero drawing follows it.
 */
export const HERO_WORD_EVENT = "hero-word";
export const WORD_COUNT = WORDS.length;
const announce = (i: number) =>
  window.dispatchEvent(new CustomEvent(HERO_WORD_EVENT, { detail: i }));

export function RotatingWord() {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const q = gsap.utils.selector(ref);
        const words = q("[data-word]");
        // Words sit stacked in one grid cell; all but the last start below.
        gsap.set(words.slice(0, -1), { yPercent: 110, autoAlpha: 0 });

        // Marks the cycle as running (the a11y audit waits for it).
        const el = ref.current!;
        el.setAttribute("data-rotating", "");
        const tl = gsap.timeline({
          // After the intro on a first visit, a beat after load otherwise.
          delay: introPending() ? 2.2 : 0.8,
          defaults: { duration: 0.45, ease: "expo.out" },
          onComplete: () => el.removeAttribute("data-rotating"),
        });
        const order = [words.length - 1, 0, 1, 2, words.length - 1];
        for (let i = 1; i < order.length; i++) {
          const out = words[order[i - 1]!]!;
          const next = words[order[i]!]!;
          const at = (i - 1) * 1.05;
          tl.to(out, { yPercent: -110, autoAlpha: 0 }, at)
            .fromTo(
              next,
              { yPercent: 110, autoAlpha: 0 },
              { yPercent: 0, autoAlpha: 1 },
              at,
            )
            .call(announce, [order[i]!], at);
        }
        return () => {
          el.removeAttribute("data-rotating");
          gsap.set(words, { clearProps: "all" });
          announce(WORD_COUNT);
        };
      });
    },
    { scope: ref },
  );

  return (
    <>
      <span className="sr-only">
        {WORDS.join(", ")}: {LAST}.
      </span>
      <span
        ref={ref}
        aria-hidden="true"
        className="inline-grid overflow-hidden pb-[0.12em] align-bottom"
      >
        {[...WORDS, LAST].map((w) => (
          <span
            key={w}
            data-word
            className={`text-accent italic [grid-area:1/1] ${w === LAST ? "" : "invisible"}`}
          >
            {w}.
          </span>
        ))}
      </span>
    </>
  );
}
