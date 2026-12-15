import { useEffect, useState } from "react";

import type { Section } from "~/lib/markdown.server";

/**
 * The case study's sections, in the empty column beside the text from lg
 * (review F8). Sticky, mono, numbered like the headings. The current section
 * is the last one whose heading has passed 65% of the window, the same line
 * at which the reading line lights its marker.
 */
export function SectionIndex({ sections }: { sections: Section[] }) {
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    const headings = sections
      .map((s) => document.getElementById(s.id))
      .filter((h): h is HTMLElement => h !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = innerHeight * 0.65;
      const passed = headings.filter(
        (h) => h.getBoundingClientRect().top < line,
      );
      setCurrent(passed.at(-1)?.id);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [sections]);

  if (sections.length < 2) return null;

  return (
    <nav
      aria-label="Sections"
      className="sticky top-8 hidden self-start lg:block"
    >
      <ol className="border-l border-rule">
        {sections.map((s) => {
          const here = s.id === current;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={here ? "location" : undefined}
                className={`-ml-px flex min-h-8 items-baseline gap-3 border-l py-1 pl-4 meta transition-colors hover:text-ink ${here ? "border-accent text-ink" : "border-transparent text-muted"}`}
              >
                <span>{s.n}</span>
                <span className="normal-case">{s.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
