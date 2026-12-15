import { Link } from "react-router";

import { useMagnetic } from "~/lib/magnetic";

// The site's two call-to-action buttons (home hero, About, case studies).
// Both lean toward a mouse pointer (lib/magnetic.ts).

export function ContactButton({ label = "Get in touch" }: { label?: string }) {
  const ref = useMagnetic<HTMLAnchorElement>();
  return (
    <Link
      viewTransition
      ref={ref}
      to="/contact"
      className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink"
    >
      {label}
    </Link>
  );
}

export function ResumeButton({ href }: { href: string }) {
  const ref = useMagnetic<HTMLAnchorElement>();
  return (
    <a
      ref={ref}
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper"
    >
      Resume
      <span className="meta opacity-70">PDF</span>
    </a>
  );
}
