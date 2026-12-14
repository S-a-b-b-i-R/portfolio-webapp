import { useRef } from "react";

import { introPending } from "~/lib/intro";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "~/lib/motion";

// "I build software for inventory / point of sale / approvals / the whole
// business." The last word is what the prerendered page shows, so the cycle
// starts and ends there and only ever leaves the visible state briefly. It
// runs (under 5 s each time, WCAG 2.2.2) whenever the sentence, or an
// element marked `data-word-stage` (the hero drawing), scrolls into view,
// so it's never over before anyone sees it; with reduced motion or without
// JavaScript it never moves. Screen readers get the whole sentence once,
// from the sr-only text.

export const WORDS = ["inventory", "point of sale", "approvals"];
export const LAST = "the whole business";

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

        const el = ref.current!;
        let tl: gsap.core.Timeline | undefined;
        let first = true;

        const play = () => {
          // One run at a time; a stage entering mid-run doesn't restart it.
          if (el.hasAttribute("data-rotating")) return;
          // Marks the cycle as running (the a11y audit waits for it).
          el.setAttribute("data-rotating", "");
          tl?.kill();
          tl = gsap.timeline({
            // After the intro on a first visit, a beat after load otherwise;
            // straight away when it scrolls in later.
            delay: first ? (introPending() ? 2.2 : 0.8) : 0.2,
            defaults: { duration: 0.45, ease: "expo.out" },
            onComplete: () => el.removeAttribute("data-rotating"),
          });
          first = false;
          const order = [words.length - 1, 0, 1, 2, words.length - 1];
          for (let i = 1; i < order.length; i++) {
            const out = words[order[i - 1]!]!;
            const next = words[order[i]!]!;
            const at = (i - 1) * 1.05;
            tl.to(out, { yPercent: -110, autoAlpha: 0 }, at)
              .fromTo(
                next,
                { yPercent: 110, autoAlpha: 0 },
                // Not applied until its turn: the last step brings back the
                // word that's showing now, which mustn't vanish meanwhile.
                { yPercent: 0, autoAlpha: 1, immediateRender: false },
                at,
              )
              .call(announce, [order[i]!], at);
          }
        };

        // The sentence and any stage: each time one comes into view.
        const stages = [
          el.closest("p") ?? el,
          ...document.querySelectorAll<HTMLElement>("[data-word-stage]"),
        ];
        const triggers = stages.map((stage) =>
          ScrollTrigger.create({
            trigger: stage,
            start: "top 85%",
            end: "bottom 15%",
            onEnter: play,
            onEnterBack: play,
          }),
        );

        return () => {
          triggers.forEach((t) => t.kill());
          tl?.kill();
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
        // Its own line: an inline box would sit off the baseline.
        className="grid justify-items-start overflow-hidden pb-[0.12em]"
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
