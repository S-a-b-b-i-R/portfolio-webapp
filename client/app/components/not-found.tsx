import { Link } from "react-router";

// The site's one ASCII moment (DESIGN-BRIEF.md): an empty project folder.
// Decorative; the heading carries the message.
const FOLDER = String.raw` .--------.
 |         '----------------.
 |                          |
 |    _ _     __    _ _     |
 |   | | |   /  \  | | |    |
 |   |_  _| | () | |_  _|   |
 |     |_|   \__/    |_|    |
 |                          |
 '--------------------------'`;

export function NotFound() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <pre
        aria-hidden="true"
        className="overflow-hidden font-mono text-[0.8125rem] leading-[1.35] text-accent sm:text-base"
      >
        {FOLDER}
      </pre>
      <h1 className="mt-10 font-display text-display">Page not found</h1>
      <p className="mt-6 max-w-xl text-lead text-muted">
        This folder is empty. The link may be old, or the page has moved.
      </p>
      <p className="mt-8">
        <Link
          viewTransition
          to="/"
          className="text-accent underline underline-offset-4"
        >
          Back to the home page
        </Link>
      </p>
    </section>
  );
}
