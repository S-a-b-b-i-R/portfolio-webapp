import { data, Link, redirect } from "react-router";

import type { Route } from "./+types/post";
import { Arrow } from "~/components/arrow";
import { ReadingLine } from "~/components/motion/reading-line";
import { site } from "~/content/site";
import { getPost, listPosts } from "~/lib/api.server";
import { formatDay } from "~/lib/dates";
import { renderMarkdown } from "~/lib/markdown.server";
import { EMPTY_SLUG } from "~/lib/prerender";

const DAY_MS = 24 * 60 * 60 * 1000;

// Runs at build time only: one prerendered page per published post.
export async function loader({ params }: Route.LoaderArgs) {
  if (params.slug === EMPTY_SLUG) throw redirect("/blog");
  const [post, all] = await Promise.all([getPost(params.slug), listPosts()]);
  if (!post) throw data(null, { status: 404 });
  const { body, media, ...rest } = post;

  // The list is newest first: the previous entry is newer.
  const i = all.findIndex((p) => p.slug === post.slug);
  const pick = (p?: (typeof all)[number]) =>
    p ? { slug: p.slug, title: p.title } : null;

  return {
    post: rest,
    html: renderMarkdown(body, media),
    // Worth showing only when it was edited a day or more after publishing.
    updated:
      Date.parse(post.updatedAt) - Date.parse(post.publishedAt) >= DAY_MS
        ? post.updatedAt
        : null,
    newer: pick(all[i - 1]),
    older: pick(all[i + 1]),
  };
}

// Only prerendered slugs have data. Any other slug reaches the SPA fallback,
// where fetching its data returns HTML instead; report that as a 404.
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch {
    throw data(null, { status: 404 });
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Post not found · ${site.name}` }];
  const { post } = loaderData;
  const title = post.seo?.title ?? `${post.title} · ${site.name}`;
  const description = post.seo?.description ?? post.summary;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: post.title },
    { property: "og:description", content: description },
    { property: "og:type", content: "article" },
    { property: "article:published_time", content: post.publishedAt },
    ...post.tags.map((t) => ({ property: "article:tag", content: t })),
  ];
}

export default function PostPage({ loaderData }: Route.ComponentProps) {
  const { post, html, updated, newer, older } = loaderData;

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <header>
        <h1 className="max-w-4xl font-display text-display">{post.title}</h1>
        <p className="mt-8 max-w-2xl text-lead">{post.summary}</p>

        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-rule py-5 sm:mt-14 lg:grid-cols-4">
          <div>
            <dt className="meta text-muted">Published</dt>
            <dd className="mt-1.5 text-sm">
              <time dateTime={post.publishedAt}>
                {formatDay(post.publishedAt)}
              </time>
            </dd>
          </div>
          {updated && (
            <div>
              <dt className="meta text-muted">Updated</dt>
              <dd className="mt-1.5 text-sm">
                <time dateTime={updated}>{formatDay(updated)}</time>
              </dd>
            </div>
          )}
          <div>
            <dt className="meta text-muted">Reading time</dt>
            <dd className="mt-1.5 text-sm">{post.readingMinutes} min</dd>
          </div>
          {post.tags.length > 0 && (
            <div>
              <dt className="meta text-muted">Tags</dt>
              <dd className="mt-1.5 text-sm">{post.tags.join(" · ")}</dd>
            </div>
          )}
        </dl>
      </header>

      <ReadingLine>
        <div
          className="prose-case mt-12"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </ReadingLine>

      <footer className="mt-24 border-t border-rule pt-10">
        {(newer || older) && (
          <nav aria-label="More posts" className="grid gap-8 sm:grid-cols-2">
            {older && (
              <Link
                viewTransition
                to={`/blog/${older.slug}`}
                className="group block"
              >
                <span className="text-sm text-muted">Older post</span>
                <span className="mt-2 block font-display text-title group-hover:text-accent">
                  {older.title}
                </span>
              </Link>
            )}
            {newer && (
              <Link
                viewTransition
                to={`/blog/${newer.slug}`}
                className="group block sm:col-start-2 sm:text-right"
              >
                <span className="text-sm text-muted">Newer post</span>
                <span className="mt-2 block font-display text-title group-hover:text-accent">
                  {newer.title}
                </span>
              </Link>
            )}
          </nav>
        )}
        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            viewTransition
            to="/blog"
            className="group inline-flex min-h-11 items-center gap-3 font-medium text-accent"
          >
            <span className="underline-offset-4 group-hover:underline">
              All posts
            </span>
            <Arrow className="size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1" />
          </Link>
          <p className="text-muted">
            Questions or corrections?{" "}
            <Link
              viewTransition
              to="/contact"
              className="text-ink underline hover:text-accent"
            >
              Get in touch
            </Link>
            .
          </p>
        </div>
      </footer>
    </article>
  );
}
