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
          viewTransition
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
              {nav.map((item, i) => (
                <li key={item.to}>
                  <NavLink
                    viewTransition
                    to={item.to}
                    className="group relative inline-flex min-h-11 items-center text-muted transition-colors before:absolute before:-inset-x-[9px] before:inset-y-0 before:content-[''] hover:text-ink aria-[current=page]:text-ink pointer-fine:min-h-6 pointer-fine:before:hidden"
                  >
                    {/* Index numbers from sm up; phones have no room. The
                        link's name stays "Projects". */}
                    <span className="inline-flex items-baseline gap-1.5">
                      <span
                        aria-hidden="true"
                        className="hidden meta text-muted group-aria-[current=page]:text-accent sm:inline"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="underline-offset-4 group-aria-[current=page]:underline">
                        {item.label}
                      </span>
                    </span>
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
