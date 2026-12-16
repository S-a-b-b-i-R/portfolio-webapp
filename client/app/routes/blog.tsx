import type { Route } from "./+types/blog";
import { InkField, PAGE_HEAD } from "~/components/ink-field";
import { ListHeader } from "~/components/list-header";
import { DrawRule } from "~/components/motion/draw-rule";
import { PostEntry } from "~/components/post-entry";
import { site } from "~/content/site";
import { listPosts } from "~/lib/api.server";
import { formatYear } from "~/lib/dates";

// Build time only.
export async function loader() {
  return { posts: await listPosts() };
}

export function meta() {
  const title = `Blog · ${site.name}`;
  const description = `Writing by ${site.name} on building software.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
  ];
}

export default function Blog({ loaderData }: Route.ComponentProps) {
  const { posts } = loaderData;
  const n = posts.length;

  // Newest first, grouped by year.
  const years = new Map<string, typeof posts>();
  for (const p of posts) {
    const y = formatYear(p.publishedAt);
    years.set(y, [...(years.get(y) ?? []), p]);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <InkField soft className={PAGE_HEAD}>
        <ListHeader
          title="Blog"
          intro="Notes from building software: what I tried, what worked, and what I would change."
          count={n > 0 ? `${n} ${n === 1 ? "post" : "posts"}` : undefined}
        />
      </InkField>

      {n === 0 ? (
        <p className="mt-14 border-t border-rule pt-12 text-muted sm:mt-20 lg:mt-12">
          Nothing published yet.
        </p>
      ) : (
        <div className="mt-14 sm:mt-20 lg:mt-12">
          {[...years].map(([year, list]) => (
            <section
              key={year}
              aria-labelledby={`year-${year}`}
              className="grid gap-x-12 lg:grid-cols-[12rem_minmax(0,1fr)]"
            >
              <DrawRule className="lg:col-span-2" />
              <h2
                id={`year-${year}`}
                className="pt-8 font-display text-display text-muted lg:sticky lg:top-8 lg:self-start"
              >
                {year}
              </h2>
              <ol>
                {list.map((p, i) => (
                  <li key={p.slug}>
                    {i > 0 && <DrawRule />}
                    <PostEntry post={p} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {/* No closing rule: the footer's rule follows (review F14). */}
        </div>
      )}
    </section>
  );
}
