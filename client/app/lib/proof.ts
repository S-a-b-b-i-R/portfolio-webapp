// Lighthouse figures for the footer and the colophon page, from
// content/lighthouse.json (written by `npm run lighthouse`, which also
// publishes the full reports). Client-safe: the footer imports it on every
// page, which costs the JSON (about 0.4 kB gzipped).
import data from "~/content/lighthouse.json";
import type { LighthouseSummary } from "~/content/types";

const summary = data as LighthouseSummary;

export const CATEGORIES = [
  { key: "performance", label: "Performance", short: "Perf." },
  { key: "accessibility", label: "Accessibility", short: "A11y" },
  { key: "bestPractices", label: "Best practices", short: "Best pr." },
  { key: "seo", label: "SEO", short: "SEO" },
] as const;

export type Proof = ReturnType<typeof getProof>;

/**
 * The headline: per category, the lowest mobile score of any page, with the
 * report it comes from. Plus every run for the full table.
 */
export function getProof() {
  const mobile = summary.runs.filter((r) => r.form === "mobile");
  const lowest = CATEGORIES.map(({ key, label, short }) => {
    const run = mobile.reduce((low, r) =>
      r.scores[key] < low.scores[key] ? r : low,
    );
    // When every page has the same score there is no weakest page.
    const tie = mobile.every((r) => r.scores[key] === run.scores[key]);
    return {
      label,
      short,
      tie,
      score: run.scores[key],
      path: run.path,
      report: run.report,
    };
  });
  return {
    measuredAt: summary.measuredAt,
    version: summary.version,
    runsPerPage: summary.runsPerPage,
    pages: mobile.length,
    lowest,
    runs: summary.runs,
  };
}
