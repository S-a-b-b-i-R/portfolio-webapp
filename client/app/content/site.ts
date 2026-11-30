// Site-wide details. Becomes the Settings document (availability, resume)
// once the admin exists; until then, edit here.
export const site = {
  name: "Sabbir Ahmed",
  /** How the name breaks across lines in the home hero. */
  nameLines: ["Sabbir", "Ahmed"],
  /** Shown with live local time in the metadata layer. */
  location: { city: "Dhaka", country: "Bangladesh", timeZone: "Asia/Dhaka" },
  /** Short role for the metadata strip. */
  title: "Full-stack engineer",
  role: "Full-stack engineer in Dhaka, building with ASP.NET MVC, .NET Core Web API and the MERN stack.",
  description:
    "Full-stack engineer in Dhaka (ASP.NET, .NET Core, MERN). Open to full-time roles from January 2027, on-site or remote.",
  availability: {
    open: true,
    text: "Open to full-time roles from 1 January 2027, on-site in Dhaka or remote. Not relocating.",
    /** Short form for the metadata strip and the rotating badge. */
    short: "Open to roles from Jan 2027",
  },
  // Points at email until the /contact page exists (slice 10).
  contact: { href: "mailto:hiresabbirahmed@gmail.com" },
  resume: { href: "/resume.pdf" },
  profiles: [
    { label: "GitHub", href: "https://github.com/S-a-b-b-i-R" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/s-a-b-b-i-r-ahmed",
    },
  ],
};
