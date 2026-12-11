import { lazy, Suspense, useRef } from "react";

import { ContactButton, ResumeButton } from "~/components/cta";
import { AvailabilityBadge } from "~/components/home/availability-badge";
import { DrawingLegend } from "~/components/home/drawing-legend";
import { HeroPortrait } from "~/components/home/hero-portrait";
import { ProofCard } from "~/components/home/proof-card";
import { RotatingWord } from "~/components/home/rotating-word";
import { LocalTime } from "~/components/local-time";
import { DrawRule } from "~/components/motion/draw-rule";
import { site } from "~/content/site";
import type { SiteSettings } from "~/content/types";
import { finishIntro, introPending } from "~/lib/intro";
import { gsap, SplitText, useGSAP } from "~/lib/motion";
import { heroOf } from "~/lib/settings";

// Name and sentence | portrait. The portrait has a fixed column and starts
// below the badge (lg:pt-44: the badge's 10rem plus 1rem), so the two never
// touch, whatever the window height. On short windows the portrait runs past
// the first screen rather than shrinking. The band below reuses the column.
const SPLIT_COLS = "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]";

// Loaded only when the admin picks the drawing (Settings → Home hero).
const BusinessDrawing = lazy(() =>
  import("~/components/home/business-drawing").then((m) => ({
    default: m.BusinessDrawing,
  })),
);

export function Hero({
  settings,
  proof,
}: {
  settings: SiteSettings;
  /** Featured project for the proof card (option E), if it has a figure. */
  proof?: Parameters<typeof ProofCard>[0]["project"];
}) {
  const { availability } = settings;
  // Options from the admin's Settings → Home hero. The portrait or the
  // drawing sits beside the name; with both, the portrait does and the
  // drawing goes under the name. On phones they follow the name. With the
  // wide name, which takes that space, the portrait stands behind the name
  // like a magazine cover ("Ahmed" runs over it), and the drawing fills the
  // gap under "Sabbir", left of "Ahmed".
  const { visual, lens, wideName, proofCard } = heroOf(settings);
  const card = proofCard && proof;
  const portrait = visual === "portrait" || visual === "both";
  const drawing = visual === "drawing" || visual === "both";
  const cover = portrait && wideName;
  // With the portrait beside the plain name, the sentence and buttons move
  // up under the name, so they're on the first screen.
  const split = portrait && !wideName;
  // Beside the portrait, the drawing (with its key) moves under a rule
  // below the first screen, with the proof card.
  const band = split && drawing;
  const root = useRef<HTMLElement>(null);

  // Role and availability are already in the strip above and on the badge,
  // so the sentence stands alone and the buttons reach the first screen.
  const copy = (
    <div className="max-w-2xl">
      <p className="font-display text-title">
        I build software for <RotatingWord />
      </p>
    </div>
  );
  const actions = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <ContactButton />
      {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
      <ul className="flex gap-6">
        {settings.profiles.map((p) => (
          <li key={p.href}>
            <a
              href={p.href}
              className="inline-flex min-h-11 items-center underline hover:text-accent"
            >
              {p.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  // The intro: the counter runs 000→100 while the name sets in letter by
  // letter, then hands over to the badge. Only when the head script asked
  // for it (first visit this session, motion allowed); otherwise the hero is
  // simply there.
  useGSAP(
    () => {
      if (!introPending()) return;
      const q = gsap.utils.selector(root);
      const [name] = q(".intro-name");
      const [digits] = q(".intro-counter [data-digits]");
      const split = SplitText.create(name!, { type: "chars" });
      const count = { n: 0 };

      gsap
        .timeline({
          onComplete: () => {
            split.revert();
            gsap.set(q(".intro-name, .intro-badge"), { clearProps: "all" });
            finishIntro();
          },
        })
        .set(name!, { visibility: "visible" })
        .to(count, {
          n: 100,
          duration: 0.95,
          ease: "power2.inOut",
          onUpdate: () => {
            digits!.textContent = String(Math.round(count.n)).padStart(3, "0");
          },
        })
        .from(
          split.chars,
          // No line masks: they'd clip the italic's overhang.
          {
            yPercent: 45,
            autoAlpha: 0,
            filter: "blur(10px)",
            duration: 1.2,
            stagger: 0.04,
          },
          0.08,
        )
        .to(
          q(".intro-counter"),
          { yPercent: -40, autoAlpha: 0, duration: 0.45 },
          0.95,
        )
        .fromTo(
          q(".intro-badge"),
          { autoAlpha: 0, scale: 0.6, rotate: -60 },
          { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.1 },
          1.0,
        );
    },
    { scope: root },
  );

  const strip = [
    { term: "Role", detail: settings.title },
    {
      term: "Based in",
      detail: `${site.location.city}, ${site.location.country}`,
    },
    {
      term: "Local time",
      detail: (
        <>
          <LocalTime /> <span className="text-muted">GMT+6</span>
        </>
      ),
    },
    {
      term: "Status",
      detail: availability.open ? (
        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="relative top-[-0.1em] inline-block size-1.5 shrink-0 rounded-full bg-accent"
          />
          {availability.short}
        </span>
      ) : (
        "Not looking right now"
      ),
    },
  ];

  return (
    <section ref={root} className="mx-auto max-w-6xl px-4 sm:px-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 md:grid-cols-4">
        {strip.map((s) => (
          <div key={s.term}>
            <dt className="meta text-muted">{s.term}</dt>
            <dd className="mt-1 text-sm">{s.detail}</dd>
          </div>
        ))}
      </dl>

      <div
        className={`relative mt-10 sm:mt-14 ${
          split
            ? `lg:grid lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12 ${SPLIT_COLS} ${band ? "" : "pb-20 sm:pb-28"}`
            : drawing && !wideName
              ? "lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-12"
              : ""
        }`}
      >
        {/* Wide name (option D): bigger, "Ahmed" pushed to the right edge,
            the badge in the gap the first line leaves. From md up only: on
            phones the name already fills the width, and the badge is taller
            than a line, so a right-aligned "Ahmed" would run into it. */}
        <h1
          className={`intro-name font-display text-hero ${
            wideName ? "md:text-[clamp(4.5rem,24vw,17rem)]" : ""
          } ${cover ? "md:relative md:z-10 md:name-over" : ""} ${
            split ? "lg:col-start-1 lg:row-start-1" : ""
          }`}
        >
          <span className="block">{site.nameLines[0]}</span>
          <span
            className={`block pl-[0.55em] italic ${
              // A hair of right padding keeps the italic's overhang inside.
              wideName ? "md:pr-[0.03em] md:pl-0 md:text-right" : ""
            }`}
          >
            {site.nameLines[1]}
          </span>
        </h1>

        {/* Beside the portrait, the sentence and the buttons come straight
            under the name, so they're on the first screen. */}
        {split && (
          <div className="mt-10 sm:mt-14 lg:col-start-1 lg:row-start-2 lg:mt-8">
            {copy}
            <div className="mt-6">{actions}</div>
            {!band && card && <ProofCard project={card} className="mt-10" />}
          </div>
        )}

        {portrait && (
          <div
            className={`relative mt-12 ${
              !wideName
                ? "w-[85%] max-w-md lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:w-full lg:max-w-none lg:pt-44"
                : // Same type size as the name, so 1.64em is both lines.
                  // Left of the badge, which keeps the top-right corner.
                  "w-[85%] max-w-md md:absolute md:top-0 md:right-36 md:mt-0 md:h-[1.64em] md:w-auto md:text-[clamp(4.5rem,24vw,17rem)] lg:right-44"
            }`}
          >
            <HeroPortrait lens={lens} className="w-full md:h-full md:w-auto" />
          </div>
        )}

        {drawing && !band && (
          <div
            // Replays the rotating word (and so the drawing) when it scrolls in.
            data-word-stage
            className={`mt-12 w-[85%] max-w-md ${
              wideName
                ? "md:absolute md:bottom-0 md:left-0 md:mt-0 md:w-[28%]"
                : "lg:mt-0 lg:w-auto lg:max-w-none lg:pt-24"
            }`}
          >
            <Suspense>
              <BusinessDrawing className="block w-full" />
            </Suspense>
          </div>
        )}

        {/* Counter and badge share one spot, top right of the name, above
            the name (which sits above the portrait in the cover layout). */}
        <div className="absolute top-0 right-0 z-20 grid w-24 sm:w-32 lg:w-40">
          <p
            aria-hidden="true"
            className="intro-counter self-center text-right font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none text-muted [grid-area:1/1]"
          >
            <span data-digits className="tabular-nums">
              000
            </span>
          </p>
          {availability.open && availability.short && (
            <AvailabilityBadge
              short={availability.short}
              className="intro-badge w-full [grid-area:1/1]"
            />
          )}
        </div>
      </div>

      {/* Under a ruled line: the drawing with its key (the sentence's words,
          lit in step), and the proof card in the portrait's column. */}
      {band && (
        <div className="pb-20 sm:pb-28">
          <DrawRule className="mt-16 sm:mt-20" />
          <div
            className={`mt-10 grid gap-12 lg:items-center lg:gap-x-12 ${SPLIT_COLS}`}
          >
            {drawing && (
              <div
                // Replays the rotating word (and the drawing) when it scrolls in.
                data-word-stage
                className="grid items-center gap-x-8 gap-y-8 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <Suspense>
                  <BusinessDrawing className="block w-[85%] max-w-md sm:w-full" />
                </Suspense>
                <DrawingLegend />
              </div>
            )}
            {card && (
              <ProofCard
                project={card}
                className={`lg:w-full lg:max-w-none ${drawing ? "" : "lg:col-start-2"}`}
              />
            )}
          </div>
        </div>
      )}

      {!split && (
        <div className="mt-10 grid items-end gap-x-12 gap-y-8 pb-20 sm:mt-14 sm:pb-28 lg:grid-cols-[minmax(0,1fr)_auto]">
          {copy}
          <div className="grid gap-y-8 lg:justify-items-end">
            {card && <ProofCard project={card} />}
            {actions}
          </div>
        </div>
      )}
    </section>
  );
}
