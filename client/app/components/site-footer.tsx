import { Fragment } from "react";
import { Link } from "react-router";

import { FooterWordmark } from "~/components/footer-wordmark";
import { LocalTime } from "~/components/local-time";
import { DrawRule } from "~/components/motion/draw-rule";
import { site } from "~/content/site";
import { formatShortDate } from "~/lib/dates";
import { getProof } from "~/lib/proof";

export function SiteFooter() {
  const proof = getProof();

  return (
    <footer className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <DrawRule />
      <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 pt-8 pb-4 meta text-muted">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <p>
          {site.location.city} <LocalTime /> GMT+6
        </p>
      </div>
      {/* Site-wide proof, sourced: the colophon links every figure to its
          report. Lowest mobile score per category across all pages. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pb-8 meta text-muted">
        <p>
          <span className="sr-only">
            Lowest Lighthouse scores across all {proof.pages} pages, mobile,
            measured {formatShortDate(proof.measuredAt)}:{" "}
            {proof.lowest.map((c) => `${c.label} ${c.score}`).join(", ")}.
          </span>
          <span aria-hidden="true">
            <span className="whitespace-nowrap">Lighthouse, mobile:</span>{" "}
            {proof.lowest.map((c, i) => (
              // The separator sits outside the no-wrap span: lines break
              // between scores, never inside one.
              <Fragment key={c.label}>
                {i > 0 && " · "}
                <span className="whitespace-nowrap">
                  {c.short} <span className="text-ink">{c.score}</span>
                </span>
              </Fragment>
            ))}
          </span>
        </p>
        <Link
          viewTransition
          to="/colophon"
          className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-accent pointer-fine:min-h-0"
        >
          Colophon
        </Link>
      </div>
      <FooterWordmark />
    </footer>
  );
}
