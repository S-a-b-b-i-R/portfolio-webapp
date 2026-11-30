import { site } from "~/content/site";

// Dates on public pages. A fixed locale and time zone so the prerendered HTML
// and the hydrated page always print the same thing.
const opts = { timeZone: site.location.timeZone } as const;

/** "30 November 2026". */
export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    ...opts,
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** "30 Nov 2026". */
export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    ...opts,
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** "30 Nov". */
export const formatDayMonth = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    ...opts,
    day: "numeric",
    month: "short",
  });

/** "2026". */
export const formatYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { ...opts, year: "numeric" });
