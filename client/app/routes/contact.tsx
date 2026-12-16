import type { Route } from "./+types/contact";
import { ContactForm } from "~/components/contact-form";
import { InkField, PAGE_HEAD } from "~/components/ink-field";
import { LocalTime } from "~/components/local-time";
import { site } from "~/content/site";
import { getSettings } from "~/lib/api.server";

// Build time only.
export async function loader() {
  return { settings: await getSettings() };
}

export function meta() {
  const title = `Contact · ${site.name}`;
  const description = `Get in touch with ${site.name} about a role, a project or a blog post.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
  ];
}

const tapLink = "inline-flex min-h-11 items-center link pointer-fine:min-h-6";

export default function Contact({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData;
  const { availability } = settings;

  const details = [
    {
      term: "Email",
      detail: (
        <a href={`mailto:${settings.email}`} className={`${tapLink} break-all`}>
          {settings.email}
        </a>
      ),
    },
    {
      term: "Local time",
      detail: (
        <>
          {site.location.city} <LocalTime />{" "}
          <span className="text-muted">GMT+6</span>
        </>
      ),
    },
    {
      term: "Status",
      detail:
        availability.open && availability.short
          ? availability.short
          : "Not looking right now",
    },
    settings.profiles.length > 0 && {
      term: "Elsewhere",
      detail: (
        <ul className="flex flex-wrap gap-x-5">
          {settings.profiles.map((p) => (
            <li key={p.href}>
              <a href={p.href} className={tapLink}>
                {p.label}
              </a>
            </li>
          ))}
        </ul>
      ),
    },
  ].filter((d) => !!d);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <InkField soft className={PAGE_HEAD}>
        <h1 className="font-display text-hero">Contact</h1>
      </InkField>

      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="max-w-2xl">
          <p className="text-lead">
            A role, a project, or a question about something I wrote: send a
            message and it comes straight to my inbox.
          </p>
          {availability.open && availability.text && (
            <p className="mt-4 text-muted">{availability.text}</p>
          )}
          <div className="mt-12">
            <noscript>
              <p className="border-l-2 border-accent py-1 pl-4">
                The form needs JavaScript. Email me instead at{" "}
                <a href={`mailto:${settings.email}`} className="link">
                  {settings.email}
                </a>
                .
              </p>
            </noscript>
            <ContactForm email={settings.email} />
          </div>
        </div>

        <dl className="grid content-start gap-x-6 gap-y-5 self-start border-y border-rule py-5 sm:grid-cols-2 lg:grid-cols-1">
          {details.map((d) => (
            <div key={d.term}>
              <dt className="meta text-muted">{d.term}</dt>
              <dd className="mt-1.5 text-sm">{d.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
