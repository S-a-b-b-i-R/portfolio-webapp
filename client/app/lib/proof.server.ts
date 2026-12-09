// Lighthouse figures for the About page, from content/lighthouse.json
// (written by `npm run lighthouse`, which also publishes the full reports).
import data from "~/content/lighthouse.json";
import type { LighthouseSummary } from "~/content/types";

const summary = data as LighthouseSummary;

export const CATEGORIES = [
  { key: "performance", label: "Performance" },
  { key: "accessibility", label: "Accessibility" },
  { key: "bestPractices", label: "Best practices" },
  { key: "seo", label: "SEO" },
] as const;

export type Proof = ReturnType<typeof getProof>;

/**
 * The headline: per category, the lowest mobile score of any page, with the
 * report it comes from. Plus every run for the full table.
 */
export function getProof() {
  const mobile = summary.runs.filter((r) => r.form === "mobile");
  const lowest = CATEGORIES.map(({ key, label }) => {
    const run = mobile.reduce((low, r) =>
      r.scores[key] < low.scores[key] ? r : low,
    );
    // When every page has the same score there is no weakest page.
    const tie = mobile.every((r) => r.scores[key] === run.scores[key]);
    return {
      label,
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
