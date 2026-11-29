import { Link, NavLink } from "react-router";

const nav = [
  { to: "/projects", label: "Projects" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-8 gap-y-3 px-4 py-6 sm:px-8">
      <Link to="/" className="font-display text-2xl leading-none">
        Sabbirr Ahmed
      </Link>
      <nav aria-label="Main">
        <ul className="flex gap-5 text-sm sm:gap-7">
          {nav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className="text-muted underline-offset-4 transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline"
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
