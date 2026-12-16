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

/**
 * Steering: the drawing's stations and its key can take the sentence over.
 * A station under the mouse previews its word; a key button pins one (press
 * it again to let go). While either holds a word, the cycle stays paused.
 * Fired on window with what's held: `word` (a WORDS index, WORD_COUNT for
 * the whole business, or null to hand the sentence back) and `pinned`.
 */
export const HERO_STEER_EVENT = "hero-steer";
export type Steer = { word: number | null; pinned: number | null };

let hovered: number | null = null;
let pinned: number | null = null;
let held: number | null = null;
let letGo = 0;

const send = () => {
  const word = hovered ?? pinned;
  window.clearTimeout(letGo);
  const fire = () => {
    held = word;
    window.dispatchEvent(
      new CustomEvent<Steer>(HERO_STEER_EVENT, { detail: { word, pinned } }),
    );
  };
  // Letting go waits a beat, so moving between stations doesn't flicker
  // back to the whole sentence; taking over is immediate.
  if (word === null && held !== null) letGo = window.setTimeout(fire, 250);
  else fire();
};

/** The station (or key item) under the mouse, or null when it leaves. */
export function hoverWord(i: number | null) {
  if (hovered === i) return;
  hovered = i;
  send();
}

/** Pins a word, or lets go of it if it's the one pinned. */
export function pinWord(i: number) {
  pinned = pinned === i ? null : i;
  send();
}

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

        let steering = false;
        let shown = words.length - 1;
        const track = (e: Event) => {
          shown = (e as CustomEvent<number>).detail;
        };
        window.addEventListener(HERO_WORD_EVENT, track);

        const play = () => {
          // One run at a time; a stage entering mid-run doesn't restart it.
          // Nor while someone is steering it from the drawing.
          if (steering || el.hasAttribute("data-rotating")) return;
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

        // Steered: stop the cycle and bring the asked-for word in quickly.
        const steer = (e: Event) => {
          const { word } = (e as CustomEvent<Steer>).detail;
          steering = word !== null;
          const target = word ?? words.length - 1;
          tl?.kill();
          el.removeAttribute("data-rotating");
          first = false;
          const quick = { duration: 0.3, ease: "expo.out", overwrite: true };
          words.forEach((w, i) => {
            if (i === target) {
              if (i !== shown || +gsap.getProperty(w, "opacity") < 1)
                gsap.fromTo(
                  w,
                  { yPercent: 110, autoAlpha: 0 },
                  { yPercent: 0, autoAlpha: 1, ...quick },
                );
            } else if (+gsap.getProperty(w, "opacity") > 0) {
              gsap.to(w, { yPercent: -110, autoAlpha: 0, ...quick });
            }
          });
          if (target !== shown) announce(target);
        };
        window.addEventListener(HERO_STEER_EVENT, steer);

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
          window.removeEventListener(HERO_WORD_EVENT, track);
          window.removeEventListener(HERO_STEER_EVENT, steer);
          triggers.forEach((t) => t.kill());
          tl?.kill();
          el.removeAttribute("data-rotating");
          gsap.set(words, { clearProps: "all" });
          announce(WORD_COUNT);
        };
      });

      // Reduced motion: steering still swaps the word, without movement.
      gsap.matchMedia().add("(prefers-reduced-motion: reduce)", () => {
        const words = gsap.utils.selector(ref)("[data-word]");
        let shown = words.length - 1;
        const steer = (e: Event) => {
          const { word } = (e as CustomEvent<Steer>).detail;
          const target = word ?? words.length - 1;
          words.forEach((w, i) =>
            gsap.set(w, { autoAlpha: i === target ? 1 : 0 }),
          );
          if (target !== shown) announce((shown = target));
        };
        window.addEventListener(HERO_STEER_EVENT, steer);
        return () => {
          window.removeEventListener(HERO_STEER_EVENT, steer);
          gsap.set(words, { clearProps: "all" });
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
