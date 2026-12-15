import { site } from "~/content/site";

/** The site name, top left, linking home (admin login and the fallback). */
export function HomeMark() {
  return (
    <a
      href="/"
      className="absolute top-4 left-4 inline-flex min-h-11 items-center font-display text-2xl hover:text-accent sm:left-8"
    >
      {site.name}
    </a>
  );
}
