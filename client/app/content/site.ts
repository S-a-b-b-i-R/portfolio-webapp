// Fixed site-wide details. Everything that changes (role, availability,
// résumé, email, profiles) is in the Settings document, edited in the admin
// and read at build time (lib/api.server.ts getSettings).
export const site = {
  name: "Sabbir Ahmed",
  /** Production origin, for absolute links in the sitemap and RSS feed. */
  url: "https://sabbir-ahmed-dev.vercel.app",
  /** How the name breaks across lines in the home hero. */
  nameLines: ["Sabbir", "Ahmed"],
  /** Shown with live local time in the metadata layer. */
  location: { city: "Dhaka", country: "Bangladesh", timeZone: "Asia/Dhaka" },
};
