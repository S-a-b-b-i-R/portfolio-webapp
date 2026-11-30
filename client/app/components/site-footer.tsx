import { LocalTime } from "~/components/local-time";
import { DrawRule } from "~/components/motion/draw-rule";
import { site } from "~/content/site";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <DrawRule />
      <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 py-8 meta text-muted">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <p>
          {site.location.city} <LocalTime /> GMT+6
        </p>
      </div>
    </footer>
  );
}
