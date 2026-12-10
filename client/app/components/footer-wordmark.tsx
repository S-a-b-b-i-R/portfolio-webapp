import { useRef } from "react";

import { site } from "~/content/site";
import { gsap, MOTION_OK, SplitText, useGSAP } from "~/lib/motion";

// The name across the full width of the footer, in the faded rule colour:
// the last thing on every page. Sized in container units so it always fits
// the footer exactly (no sideways scroll at any width). The letters rise
// into place once, when the footer comes into view; without JavaScript or
// with reduced motion it simply sits there. Decorative: the © line already
// names the site's owner.
// Clipped by its box: with extra letter spacing (WCAG text spacing) it
// would otherwise widen the page.

/** Font size per container width that makes the name fill it (measured). */
const FIT = "20.2cqw";

export function FooterWordmark() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [first, ...rest] = site.name.split(" ");

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const split = SplitText.create(ref.current!, {
          type: "chars",
          mask: "chars",
        });
        gsap.from(split.chars, {
          yPercent: 105,
          duration: 1.2,
          stagger: 0.04,
          scrollTrigger: { trigger: ref.current, start: "top 95%", once: true },
          onComplete: () => split.revert(),
        });
        return () => split.revert();
      });
    },
    { scope: ref },
  );

  return (
    <div className="@container overflow-hidden pt-6 pb-4">
      <p
        ref={ref}
        aria-hidden="true"
        data-decorative
        className="font-display leading-[0.95] whitespace-nowrap text-rule select-none"
        style={{ fontSize: FIT }}
      >
        {first} <em>{rest.join(" ")}</em>
      </p>
    </div>
  );
}
