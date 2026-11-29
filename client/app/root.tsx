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
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import "./app.css";

// Preload the two faces every page uses so text paints in its final font
// sooner (largest paint on text-led pages waits on them).
export const links: Route.LinksFunction = () =>
  [displayFont, bodyFont].map((href) => ({
    rel: "preload",
    href,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  }));

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f6f1e9" />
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
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

// Header and footer live here, not in Layout: the header depends on the
// URL, and Layout is also what the SPA fallback page is prerendered with
// (as "/"), so keeping it URL-independent avoids hydration mismatches.
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}

// Shown by the SPA fallback (admin, unknown URLs) until the route loads.
export function HydrateFallback() {
  return <div className="min-h-dvh" />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    details = error.status === 404 ? "" : error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <Shell>
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-8">
        <h1 className="font-display text-5xl sm:text-7xl">{message}</h1>
        {details && <p className="mt-6 text-muted">{details}</p>}
        <p className="mt-6">
          <Link to="/" className="text-accent underline underline-offset-4">
            Back to the home page
          </Link>
        </p>
        {stack && (
          <pre className="mt-6 w-full overflow-x-auto text-sm">
            <code>{stack}</code>
          </pre>
        )}
      </section>
    </Shell>
  );
}
