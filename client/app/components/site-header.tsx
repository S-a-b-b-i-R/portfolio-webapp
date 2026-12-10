import { Link, NavLink, useLocation } from "react-router";

import { CommandPalette } from "~/components/command-palette/command-palette";
import { ThemeToggle } from "~/components/theme-toggle";
import { site } from "~/content/site";

const nav: { to: string; label: string }[] = [
  { to: "/projects", label: "Projects" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function SiteHeader() {
  // The home hero already shows the name at full size.
  const isHome = useLocation().pathname === "/";

  return (
    <header className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-8">
      {isHome ? (
        <span />
      ) : (
        <Link
          to="/"
          className="inline-flex min-h-11 items-center font-display text-2xl leading-none"
        >
          {site.name}
        </Link>
      )}
      {/* Below ~340px the search and theme buttons wrap under the nav. */}
      <div className="flex flex-wrap items-center justify-end gap-x-4 sm:gap-x-6">
        {nav.length > 0 && (
          <nav aria-label="Main">
            <ul className="flex gap-5 text-sm sm:gap-7">
              {nav.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className="inline-flex min-h-11 items-center text-muted underline-offset-4 transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline pointer-fine:min-h-6"
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="flex items-center">
          <CommandPalette />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
