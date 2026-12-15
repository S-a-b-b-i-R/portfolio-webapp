import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import displayFont from "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url";
import bodyFont from "@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2?url";

import type { Route } from "./+types/root";
import { HomeMark } from "./components/home-mark";
import { NotFound } from "./components/not-found";
import { SiteShell } from "./components/site-shell";
import { site } from "./content/site";
import { getSettings } from "./lib/api.server";
import { INTRO_SCRIPT } from "./lib/intro";
import { THEME_SCRIPT } from "./lib/theme";
import "./app.css";

// Build time only. The footer's contact links on every page, the 404 and the
// SPA fallback included: with ssr: false only the root may load data for
// pages that aren't prerendered, and its data is written into each of them.
export async function loader() {
  const { email, profiles } = await getSettings();
  return { contact: { email, profiles } };
}

// Preload the two faces every page uses so text paints in its final font
// sooner (largest paint on text-led pages waits on them).
export const links: Route.LinksFunction = () => [
  ...[displayFont, bodyFont].map((href) => ({
    rel: "preload",
    href,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous" as const,
  })),
  // Feed autodiscovery (routes/rss.ts).
  {
    rel: "alternate",
    type: "application/rss+xml",
    title: `Blog · ${site.name}`,
    href: "/rss.xml",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    // The theme script sets data-theme on <html> before hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f6f1e9" />
        {/* Before any paint: pick the theme so no page flashes. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        {children}
        {/* A plain "#section" link makes a history entry the router didn't
            create; all of those share the key "default" with the first page
            load, so the router "restored" the first load's position (usually
            the top) instead of following the link. Keying them by path and
            hash leaves them nothing to restore, so they go to the target. */}
        <ScrollRestoration
          getKey={(location) =>
            location.key === "default"
              ? location.pathname + location.hash
              : location.key
          }
        />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

// Routes set their own titles. This one is used when a route errors before
// its meta runs, e.g. a project slug that doesn't exist.
export function meta({ error }: Route.MetaArgs) {
  if (!error) return [{ title: site.name }];
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return [
    {
      title: `${notFound ? "Page not found" : "Something went wrong"} · ${site.name}`,
    },
    { name: "robots", content: "noindex" },
  ];
}

// Shown by the SPA fallback (admin, unknown URLs) until the route loads: the
// wordmark home, where the admin login also has it, rather than a blank page.
export function HydrateFallback() {
  return (
    <div className="min-h-dvh">
      <HomeMark />
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return (
        <SiteShell>
          <NotFound />
        </SiteShell>
      );
    }
    message = `Error ${error.status}`;
    details = error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-8">
        <h1 className="font-display text-5xl sm:text-7xl">{message}</h1>
        {details && <p className="mt-6 text-muted">{details}</p>}
        <p className="mt-6">
          <Link to="/" className="link-accent">
            Back to the home page
          </Link>
        </p>
        {stack && (
          <pre className="mt-6 w-full overflow-x-auto text-sm">
            <code>{stack}</code>
          </pre>
        )}
      </section>
    </SiteShell>
  );
}
