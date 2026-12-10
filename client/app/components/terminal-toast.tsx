import { useEffect, useSyncExternalStore } from "react";

// A small terminal-style message at the bottom of the screen: the command
// palette's hidden "whoami" command. Mounted once in the public layout so it
// outlives the palette. A polite status message: read once, never takes
// focus, closes itself after a while or with its button.

type Toast = { id: number; lines: { prompt?: boolean; text: string }[] };

let toast: Toast | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(lines: Toast["lines"]) {
  toast = { id: Date.now(), lines };
  emit();
}

function hide() {
  toast = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** How long a toast stays up. */
const SHOW_MS = 9000;

export function TerminalToast() {
  const current = useSyncExternalStore(
    subscribe,
    () => toast,
    () => null,
  );

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(t);
  }, [current]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-start sm:inset-x-6 sm:bottom-6"
    >
      {current && (
        <div
          key={current.id}
          className="toast scheme-inverse pointer-events-auto flex w-full max-w-md items-start gap-4 rounded-md border border-rule bg-paper p-4 text-ink shadow-2xl"
        >
          <pre className="min-w-0 flex-1 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap">
            {current.lines.map((l, i) => (
              <span key={i} className="block">
                {l.prompt && (
                  <span aria-hidden="true" className="text-accent">
                    ${" "}
                  </span>
                )}
                <span className={l.prompt ? "" : "text-muted"}>{l.text}</span>
              </span>
            ))}
          </pre>
          <button
            type="button"
            onClick={hide}
            className="-m-2 inline-flex size-11 shrink-0 items-center justify-center text-muted hover:text-ink pointer-fine:size-8"
          >
            <span className="sr-only">Close</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4 fill-none stroke-current stroke-[1.5]"
            >
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
