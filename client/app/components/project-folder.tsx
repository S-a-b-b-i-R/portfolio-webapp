import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

export type FolderSheet = {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
};

type Props = {
  slug: string;
  /** Printed on the folder front, e.g. "P/01". */
  projectId: string;
  /** For the link's accessible name only; the heading beside shows it. */
  title: string;
  /** Up to three images that fan out of the folder. */
  sheets: FolderSheet[];
  /** Facts printed on the folder front, e.g. "4 demos · 2 diagrams". */
  contents: string;
  /** Sizes hint for the sheets, from the folder's rendered width. */
  sizes: string;
  /** Held open (sheets fanned) by a parent, e.g. a scroll scene. */
  open?: boolean;
};

// Closed → peeking (in view) → fanned (hover, keyboard focus, or held open
// by a parent with `open`), and the
// whole folder lifts slightly on hover or focus. Only
// transforms change; with reduced motion the states switch without
// transition. The whole folder is one link to the case study.
const FAN = [
  "group-data-[state=peek]:-translate-y-[14%] group-data-[state=peek]:-rotate-3 group-hover:-translate-x-[22%] group-hover:-translate-y-[44%] group-hover:-rotate-[8deg] group-focus-visible:-translate-x-[22%] group-focus-visible:-translate-y-[44%] group-focus-visible:-rotate-[8deg] group-data-[state=open]:-translate-x-[22%] group-data-[state=open]:-translate-y-[44%] group-data-[state=open]:-rotate-[8deg]",
  "group-data-[state=peek]:-translate-y-[22%] group-hover:-translate-y-[56%] group-hover:-rotate-1 group-focus-visible:-translate-y-[56%] group-focus-visible:-rotate-1 group-data-[state=open]:-translate-y-[56%] group-data-[state=open]:-rotate-1",
  "group-data-[state=peek]:-translate-y-[10%] group-data-[state=peek]:rotate-3 group-hover:translate-x-[22%] group-hover:-translate-y-[44%] group-hover:rotate-[7deg] group-focus-visible:translate-x-[22%] group-focus-visible:-translate-y-[44%] group-focus-visible:rotate-[7deg] group-data-[state=open]:translate-x-[22%] group-data-[state=open]:-translate-y-[44%] group-data-[state=open]:rotate-[7deg]",
];

export function ProjectFolder({
  slug,
  projectId,
  title,
  sheets,
  contents,
  sizes,
  open,
}: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry!.isIntersecting),
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // With one or two sheets, use the middle and side positions.
  const order =
    sheets.length === 1 ? [1] : sheets.length === 2 ? [0, 2] : [0, 1, 2];

  return (
    <Link
      viewTransition
      ref={ref}
      to={`/projects/${slug}`}
      data-state={open ? "open" : inView ? "peek" : "closed"}
      className="group relative block aspect-[5/4] w-full focus-visible:outline-offset-8"
    >
      {/* The folder lifts and grows a little while hovered or focused.
          Perspective is set here, on the front panel's parent, without
          preserve-3d: layers then paint in DOM order (front panel last), so
          the sheets stay behind it. With preserve-3d, iOS WebKit depth-sorts
          the sheets in front of the tilting panel. */}
      <div className="absolute inset-0 transition-transform duration-700 ease-out-expo [perspective:1200px] group-hover:-translate-y-2 group-hover:scale-[1.04] group-focus-visible:-translate-y-2 group-focus-visible:scale-[1.04] motion-reduce:transition-none">
        {/* Back panel with its tab. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 500 400"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full fill-rule"
        >
          <path d="M0 40a24 24 0 0 1 24-24h132a24 24 0 0 1 17 7l18 18a24 24 0 0 0 17 7h268a24 24 0 0 1 24 24v304a24 24 0 0 1-24 24H24a24 24 0 0 1-24-24Z" />
        </svg>

        {/* Sheets, tucked in until the folder opens. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-[9%] top-[22%] bottom-[18%]"
        >
          {sheets.slice(0, 3).map((s, i) => (
            <img
              key={s.src}
              src={s.src}
              srcSet={s.srcSet}
              sizes={sizes}
              alt=""
              width={s.width}
              height={s.height}
              loading="lazy"
              decoding="async"
              className={`absolute inset-0 size-full rounded-md border border-rule bg-paper object-cover object-top shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] transition-transform duration-700 ease-out-expo motion-reduce:transition-none ${FAN[order[i]!]}`}
            />
          ))}
        </div>

        {/* Front panel: leans back a little as the folder opens. */}
        <div className="absolute inset-x-0 top-[34%] bottom-0 origin-bottom rounded-[1.25rem] border border-rule bg-paper shadow-[0_-12px_40px_-24px_rgb(0_0_0/0.4)] transition-transform duration-700 ease-out-expo group-hover:[transform:rotateX(-14deg)] group-focus-visible:[transform:rotateX(-14deg)] group-data-[state=open]:[transform:rotateX(-14deg)] group-data-[state=peek]:[transform:rotateX(-6deg)] motion-reduce:transition-none">
          <div className="flex h-full flex-col justify-end p-5 sm:p-7">
            {/* The ID, not the title: the title is already beside the
                folder (review F10). The link's name starts with what's
                visible (voice control), then names the project. */}
            <p className="font-display text-title">
              {projectId}
              <span className="sr-only"> {title}: read the case study</span>
            </p>
            <p className="mt-2 meta text-muted">{contents}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
