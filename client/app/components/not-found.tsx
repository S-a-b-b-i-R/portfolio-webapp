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

// Where a lost visitor most likely meant to go.
const EXITS = [
  { to: "/", label: "Home" },
  { to: "/projects", label: "Projects" },
  { to: "/contact", label: "Contact" },
];

export function NotFound() {
  return (
    // From lg the folder and the message sit side by side, so the way out is
    // on the first screen of a short laptop window too.
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16 lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-x-16">
      <pre
        aria-hidden="true"
        className="overflow-hidden font-mono text-[0.8125rem] leading-[1.35] text-accent sm:text-base"
      >
        {FOLDER}
      </pre>
      <div>
        <h1 className="mt-10 font-display text-display lg:mt-0">
          Page not found
        </h1>
        <p className="mt-6 max-w-xl text-lead text-muted">
          This folder is empty. The link may be old, or the page has moved.
        </p>
        <nav aria-label="Ways out" className="mt-8">
          <ul className="flex flex-wrap gap-x-8">
            {EXITS.map((e) => (
              <li key={e.to}>
                <Link
                  viewTransition
                  to={e.to}
                  className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
                >
                  {e.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
