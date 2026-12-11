// Helpers over the Settings document (GET /api/settings).
import type { HeroSettings, SiteSettings } from "~/content/types";

/**
 * The short role for use mid-sentence: "Full-stack engineer" becomes
 * "full-stack engineer", but "AI engineer" or "UX designer" stay as they are.
 */
export const roleInSentence = ({ title }: Pick<SiteSettings, "title">) =>
  /^[A-Z][a-z]/.test(title)
    ? title.charAt(0).toLowerCase() + title.slice(1)
    : title;

/** The plain hero: name, badge, empty right half. */
export const HERO_DEFAULTS: HeroSettings = {
  visual: "none",
  lens: false,
  wideName: false,
  proofCard: false,
};

/** The hero settings, with defaults for documents saved before they existed. */
export const heroOf = ({ hero }: Pick<SiteSettings, "hero">): HeroSettings => ({
  ...HERO_DEFAULTS,
  ...hero,
});
