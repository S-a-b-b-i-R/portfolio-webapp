import { setTheme, useTheme } from "~/lib/theme";

// A toggle button ("Dark theme", pressed or not). Which icon shows is decided
// by CSS from <html data-theme>, so it's right on the prerendered page before
// React knows the theme; aria-pressed joins once it does.
export function ThemeToggle() {
  const theme = useTheme();

  return (
    <button
      type="button"
      aria-label="Dark theme"
      aria-pressed={theme === null ? undefined : theme === "dark"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="group inline-grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-ink"
    >
      {/* Moon: offered in the light theme. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="theme-icon-moon size-5 fill-none stroke-current stroke-[1.5] transition-transform duration-500 ease-out motion-safe:group-hover:-rotate-12"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20.25 14.6A8.25 8.25 0 0 1 9.4 3.75a8.25 8.25 0 1 0 10.85 10.85Z"
        />
      </svg>
      {/* Sun: offered in the dark theme. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="theme-icon-sun size-5 fill-none stroke-current stroke-[1.5] transition-transform duration-700 ease-out motion-safe:group-hover:rotate-45"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          strokeLinecap="round"
          d="M12 2.75v1.5M12 19.75v1.5M21.25 12h-1.5M4.25 12h-1.5M18.54 5.46l-1.06 1.06M6.52 17.48l-1.06 1.06M18.54 18.54l-1.06-1.06M6.52 6.52 5.46 5.46"
        />
      </svg>
    </button>
  );
}
