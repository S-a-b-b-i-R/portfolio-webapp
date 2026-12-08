// Helpers over the Settings document (GET /api/settings).
import type { SiteSettings } from "~/content/types";

/**
 * The short role for use mid-sentence: "Full-stack engineer" becomes
 * "full-stack engineer", but "AI engineer" or "UX designer" stay as they are.
 */
export const roleInSentence = ({ title }: Pick<SiteSettings, "title">) =>
  /^[A-Z][a-z]/.test(title)
    ? title.charAt(0).toLowerCase() + title.slice(1)
    : title;
