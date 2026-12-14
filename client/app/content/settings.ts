// Seed source only: `npm run seed` in server/ creates the Settings document
// from this when it doesn't exist yet. After that, edit them in the admin
// (Settings); changes here don't reach the site. Must stay free of Vite-only
// imports (the server seed imports it).
import type { SiteSettings } from "./types";

export const initialSettings: SiteSettings = {
  title: "Full-stack engineer",
  role: "Full-stack engineer in Dhaka, building with ASP.NET MVC, .NET Core Web API and the MERN stack.",
  description:
    "Full-stack engineer in Dhaka (ASP.NET, .NET Core, MERN). Taking freelance projects now; open to full-time roles from January 2027, on-site or remote.",
  availability: {
    open: true,
    short: "Freelance now · roles Jan 2027",
    text: "Taking small freelance projects now, and open to full-time roles from 1 January 2027, on-site in Dhaka or remote. Not relocating.",
  },
  resumeUrl: "/resume.pdf",
  email: "hiresabbirahmed@gmail.com",
  profiles: [
    { label: "GitHub", href: "https://github.com/S-a-b-b-i-R" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/s-a-b-b-i-r-ahmed",
    },
  ],
};
