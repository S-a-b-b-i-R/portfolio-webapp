import { type CSSProperties, lazy, Suspense } from "react";

import { ContactButton, ResumeButton } from "~/components/cta";
import { AvailabilityBadge } from "~/components/home/availability-badge";
import { DrawingLegend } from "~/components/home/drawing-legend";
import { HeroPortrait } from "~/components/home/hero-portrait";
import { InkField } from "~/components/home/ink-field";
import { ProofCard } from "~/components/home/proof-card";
import { RotatingWord } from "~/components/home/rotating-word";
import { LocalTime } from "~/components/local-time";
import { DrawWave } from "~/components/motion/draw-wave";
import { about } from "~/content/about";
import { site } from "~/content/site";
import type { SiteSettings } from "~/content/types";
import { heroOf } from "~/lib/settings";

// Name, sentence and buttons | portrait. The portrait runs from the top of
// the name to the bottom of the buttons (as large a 4:5 box as that space and
// its 24rem column allow), so the two blocks end together, and the badge sits
// in the gap between them, clear of the face. The band below reuses the column.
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

  // Role is in the strip above and availability on the badge,
  // so the sentence stands alone and the buttons reach the first screen.
  const copy = (
    <div data-ink-quiet className="max-w-2xl">
      <p className="font-display text-title short:text-5xl">
        I build software for <RotatingWord />
      </p>
    </div>
  );
  const actions = (
    <div data-ink-quiet className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <ContactButton />
      {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
      <ul className="flex gap-6">
        {settings.profiles.map((p) => (
          <li key={p.href}>
            <a href={p.href} className="inline-flex min-h-11 items-center link">
              {p.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  // The intro (lib/intro.ts, `.intro-*` in app.css): the counter runs
  // 000→100 while the name sets in letter by letter, then hands over to the
  // badge. Pure CSS, so it starts with the first paint rather than waiting
  // for the app to load. The letters are always in the markup; they move
  // only while <html data-intro> is set.
  const [first, last] = site.nameLines;
  const letters = (word: string, from = 0) =>
    [...word].map((c, i) => (
      <span
        key={i}
        className="intro-char"
        style={{ "--i": from + i } as CSSProperties}
      >
        {c}
      </span>
    ));

  // The metadata strip: what the badge doesn't already say. Availability is
  // the badge's (and /contact's); here, the facts a skimming reader needs,
  // taken from the About page's own data so the two can't disagree.
  const roles = about.experience.roles;
  const since = roles[roles.length - 1]!.start.slice(0, 4);
  const publishers = [
    ...new Set(
      about.publications.map((p) =>
        p.venue.includes("MDPI") ? "MDPI" : p.venue.split(" ")[0]!,
      ),
    ),
  ];
  const strip = [
    { term: "Role", detail: settings.title },
    {
      term: "Currently",
      detail: `${about.experience.org}, since ${since}`,
    },
    {
      term: "Local time",
      detail: (
        <>
          {site.location.city} <LocalTime />{" "}
          <span className="text-muted">GMT+6</span>
        </>
      ),
    },
    {
      term: "Published",
      detail: `${about.publications.length} papers · ${publishers.join(", ")}`,
    },
  ];

  return (
    <InkField>
      <section className="mx-auto max-w-6xl px-4 sm:px-8">
        <dl
          data-ink-start
          data-ink-quiet
          data-ink-hush
          className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 md:grid-cols-4 short:py-3"
        >
          {strip.map((s) => (
            <div key={s.term}>
              <dt className="meta text-muted">{s.term}</dt>
              <dd className="mt-1 text-sm">{s.detail}</dd>
            </div>
          ))}
        </dl>

        <div
          className={`relative mt-10 sm:mt-14 short:mt-8 ${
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
            data-ink-quiet
            className={`intro-name font-display text-hero max-[22.5rem]:text-[4rem] ${
              wideName
                ? "md:text-[clamp(4.5rem,24vw,17rem)]"
                : split
                  ? // Beside the portrait, "Ahmed" (about 3.05em with its indent)
                    // must end 1rem before the badge at the name column's edge:
                    // the column is min(100vw, 72rem) less 4rem padding, the
                    // 24rem portrait and its 3rem gap; the badge is 10rem.
                    "lg:text-[min(var(--text-hero),calc((min(100vw,72rem)-43rem)/3.05))] short:text-[min(clamp(4.5rem,min(16vw,20svh),12.5rem),calc((min(100vw,72rem)-43rem)/3.05))]"
                  : "short:text-[clamp(4.5rem,min(16vw,20svh),12.5rem)]"
            } ${cover ? "md:relative md:z-10 md:name-over" : ""} ${
              split ? "lg:col-start-1 lg:row-start-1" : ""
            }`}
          >
            {/* Read as one name, not letter by letter. */}
            <span className="sr-only">{`${first} ${last}`}</span>
            <span aria-hidden="true" className="block">
              {letters(first)}
            </span>
            <span
              aria-hidden="true"
              className={`block pl-[0.55em] italic ${
                // A hair of right padding keeps the italic's overhang inside.
                wideName ? "md:pr-[0.03em] md:pl-0 md:text-right" : ""
              }`}
            >
              {letters(last, first.length)}
            </span>
          </h1>

          {/* Counter and badge share one spot, top right of the name (beside
            the portrait: at the name column's edge), above the name (which
            sits above the portrait in the cover layout).
            Right after the name in the markup, so Tab reaches the badge
            before the buttons below it. */}
          <div
            data-ink-quiet
            className={`absolute top-0 right-0 z-20 grid w-[5.5rem] min-[22.5rem]:w-28 sm:w-32 lg:w-40 ${split ? "lg:right-[27rem]" : ""}`}
          >
            <p
              aria-hidden="true"
              className="intro-counter self-center text-right font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none text-muted [grid-area:1/1]"
            >
              <span data-digits className="tabular-nums" />
            </p>
            {availability.open && availability.short && (
              <AvailabilityBadge
                short={availability.short}
                className="intro-badge w-full [grid-area:1/1]"
              />
            )}
          </div>

          {/* Beside the portrait, the sentence and the buttons come straight
            under the name, so they're on the first screen. */}
          {split && (
            <div className="mt-10 sm:mt-14 lg:col-start-1 lg:row-start-2 lg:mt-8 short:mt-5">
              {copy}
              <div className="mt-6 short:mt-5">{actions}</div>
              {!band && card && <ProofCard project={card} className="mt-10" />}
            </div>
          )}

          {portrait && (
            <div
              // Only where it can stand beside (or behind) the name: on phones
              // and narrow tablets it would sit alone under the buttons.
              className={`relative hidden ${
                !wideName
                  ? // A size container stretched over both rows: it adds no
                    // height of its own, and the portrait fits inside it.
                    "lg:[container-type:size] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:self-stretch"
                  : // Same type size as the name, so 1.64em is both lines.
                    // Left of the badge, which keeps the top-right corner.
                    "md:absolute md:top-0 md:right-36 md:block md:h-[1.64em] md:w-auto md:text-[clamp(4.5rem,24vw,17rem)] lg:right-44"
              }`}
            >
              <HeroPortrait
                lens={lens}
                // The same breakpoints as the wrapper's hidden/block.
                shownFrom={
                  wideName ? "(min-width: 48rem)" : "(min-width: 64rem)"
                }
                className={
                  split
                    ? "w-full lg:ml-auto lg:w-[min(100cqw,80cqh)]"
                    : "w-full md:h-full md:w-auto"
                }
              />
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
        </div>

        {/* Under a ruled line: the drawing with its key (the sentence's words,
          lit in step), and the proof card in the portrait's column. On
          tablets the card stands beside the drawing (key under it); on
          phones they stack. */}
        {band && (
          <div className="pb-20 sm:pb-28">
            <DrawWave className="mt-16 sm:mt-20" />
            <div
              className={`mt-10 grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-center md:gap-x-10 lg:gap-x-12 ${SPLIT_COLS}`}
            >
              {drawing && (
                <div
                  // Replays the rotating word (and the drawing) when it scrolls in.
                  data-word-stage
                  data-ink-quiet
                  className="grid items-center gap-x-8 gap-y-8 sm:grid-cols-[minmax(0,1fr)_auto] md:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <Suspense>
                    <BusinessDrawing className="mx-auto block w-[85%] max-w-md sm:mx-0 sm:w-full" />
                  </Suspense>
                  {/* Centred under the drawing on phones, beside it from sm. */}
                  <DrawingLegend className="text-center sm:text-left" />
                </div>
              )}
              {card && (
                <ProofCard
                  project={card}
                  className={`md:w-full md:max-w-none ${drawing ? "" : "md:col-start-2"}`}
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
    </InkField>
  );
}
