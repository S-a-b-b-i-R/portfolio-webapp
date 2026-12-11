import { useEffect, useState } from "react";

import {
  HERO_WORD_EVENT,
  LAST,
  WORD_COUNT,
  WORDS,
} from "~/components/home/rotating-word";

/**
 * The key beside the hero drawing: the sentence's words, one per station.
 * The word the sentence shows is in ink, the rest muted; on "the whole
 * business" (the resting state the prerendered page, reduced motion and no
 * JavaScript show) all are. Decorative: the sentence says the same.
 */
export function DrawingLegend({ className = "" }: { className?: string }) {
  const [word, setWord] = useState(WORD_COUNT);

  useEffect(() => {
    const on = (e: Event) => setWord((e as CustomEvent<number>).detail);
    window.addEventListener(HERO_WORD_EVENT, on);
    return () => window.removeEventListener(HERO_WORD_EVENT, on);
  }, []);

  const lit = (i: number) => word === WORD_COUNT || word === i;

  return (
    <ul aria-hidden="true" className={`font-display text-lead ${className}`}>
      {WORDS.map((w, i) => (
        <li key={w} className={lit(i) ? "text-ink" : "text-muted"}>
          {w[0]!.toUpperCase() + w.slice(1)}
        </li>
      ))}
      <li
        className={`mt-3 italic ${word === WORD_COUNT ? "text-ink" : "text-muted"}`}
      >
        {LAST[0]!.toUpperCase() + LAST.slice(1)}.
      </li>
    </ul>
  );
}
