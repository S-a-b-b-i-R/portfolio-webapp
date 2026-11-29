import { site } from "~/content/site";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <p className="border-t border-rule py-8 text-sm text-muted">
        © {new Date().getFullYear()} {site.name}
      </p>
    </footer>
  );
}
