import { Link } from "react-router";

import { site } from "~/content/site";

export function meta() {
  return [
    { title: `Page not found · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export default function NotFound() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-24 sm:px-8">
      <p className="text-sm text-muted">404</p>
      <h1 className="mt-2 font-display text-5xl sm:text-7xl">Page not found</h1>
      <p className="mt-6">
        <Link to="/" className="text-accent underline underline-offset-4">
          Back to the home page
        </Link>
      </p>
    </section>
  );
}
