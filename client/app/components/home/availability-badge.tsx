import { Link } from "react-router";

import { site } from "~/content/site";

/**
 * A slowly rotating ring of text around an arrow, linking to contact. The
 * ring is decoration (its words are also the link's accessible name).
 */
export function AvailabilityBadge({
  short,
  className = "",
}: {
  /** e.g. "Open to roles from Jan 2027". At most 30 characters (the ring). */
  short: string;
  className?: string;
}) {
  const ring = `${short} · ${site.location.city} or remote · `;
  // Circumference of r=80 in a 200-unit box (units sized so the ring text
  // computes to 14px on a 10rem badge; the badge scales it); textLength
  // stretches the spacing so the ring closes exactly. Phones get a smaller
  // badge, so a shorter ring in bigger letters, still readable at 7rem.
  const circumference = 2 * Math.PI * 80;
  const text = "fill-current font-mono tracking-[0.08em] uppercase";

  return (
    <Link
      viewTransition
      to="/contact"
      aria-label={`Get in touch. ${short}, ${site.location.city} or remote.`}
      className={`group relative grid aspect-square place-items-center overflow-hidden rounded-full text-ink ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="badge-spin absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <path
            id="badge-ring"
            d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0"
          />
        </defs>
        <text
          className={`${text} hidden text-[14px] sm:inline`}
          textLength={circumference}
          lengthAdjust="spacing"
        >
          <textPath href="#badge-ring">{ring}</textPath>
        </text>
        <text
          className={`${text} text-[19px] sm:hidden`}
          textLength={circumference}
          lengthAdjust="spacing"
        >
          <textPath href="#badge-ring">{`${short} · `}</textPath>
        </text>
      </svg>
      <span className="grid size-[44%] place-items-center rounded-full bg-accent text-paper transition-transform duration-500 ease-out motion-safe:group-hover:scale-110">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-1/2 fill-none stroke-current stroke-[1.75] transition-transform duration-500 ease-out motion-safe:group-hover:rotate-45"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 17 17 7M8 7h9v9"
          />
        </svg>
      </span>
    </Link>
  );
}
