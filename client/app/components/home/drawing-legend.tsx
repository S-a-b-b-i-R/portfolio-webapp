import { useEffect, useState } from "react";

import {
  HERO_STEER_EVENT,
  HERO_WORD_EVENT,
  hoverWord,
  LAST,
  pinWord,
  type Steer,
  WORD_COUNT,
  WORDS,
} from "~/components/home/rotating-word";

const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);

/**
 * The key beside the hero drawing: the sentence's words, one per station,
 * and the whole business. The word the sentence shows is in ink, the rest
 * muted; on "the whole business" (the resting state the prerendered page,
 * reduced motion and no JavaScript show) all are. Each is a toggle: pressing
 * one lights its part of the drawing and holds the sentence on its word
 * until it's pressed again; the mouse previews them on hover.
 */
export function DrawingLegend({ className = "" }: { className?: string }) {
  const [word, setWord] = useState(WORD_COUNT);
  const [pinned, setPinned] = useState<number | null>(null);

  useEffect(() => {
    const onWord = (e: Event) => setWord((e as CustomEvent<number>).detail);
    const onSteer = (e: Event) =>
      setPinned((e as CustomEvent<Steer>).detail.pinned);
    window.addEventListener(HERO_WORD_EVENT, onWord);
    window.addEventListener(HERO_STEER_EVENT, onSteer);
    return () => {
      window.removeEventListener(HERO_WORD_EVENT, onWord);
      window.removeEventListener(HERO_STEER_EVENT, onSteer);
    };
  }, []);

  const items = [...WORDS.map(cap), `${cap(LAST)}.`];

  return (
    <ul
      aria-label="Light up a part of the drawing"
      className={`font-display text-lead ${className}`}
    >
      {items.map((label, i) => {
        const lit = word === WORD_COUNT || word === i;
        return (
          <li key={label} className={i === WORD_COUNT ? "mt-3" : ""}>
            <button
              type="button"
              aria-pressed={pinned === i}
              onClick={() => pinWord(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && hoverWord(i)}
              onPointerLeave={(e) =>
                e.pointerType === "mouse" && hoverWord(null)
              }
              className={`cursor-pointer py-0.5 underline-offset-[0.2em] transition-colors duration-200 hover:text-ink aria-pressed:underline aria-pressed:decoration-accent aria-pressed:decoration-1 ${
                i === WORD_COUNT ? "italic" : ""
              } ${lit ? "text-ink" : "text-muted"}`}
            >
              {label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
