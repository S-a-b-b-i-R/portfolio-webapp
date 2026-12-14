import { Link } from "react-router";

import { Arrow } from "~/components/arrow";
import { DrawRule } from "~/components/motion/draw-rule";
import { PostEntry } from "~/components/post-entry";
import { SectionNumeral } from "~/components/section-numeral";
import type { PostCard } from "~/content/types";

/** The newest posts, under Selected work. Not rendered without posts. */
export function LatestPosts({ posts }: { posts: PostCard[] }) {
  return (
    <section
      aria-labelledby="writing-heading"
      className="mx-auto max-w-6xl px-4 py-24 sm:px-8 sm:py-32"
    >
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <h2 id="writing-heading" className="font-display text-display">
          <SectionNumeral n={2} />
          Latest writing
        </h2>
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
      </div>
      <ol className="mt-10 sm:mt-14">
        {posts.map((p) => (
          <li key={p.slug}>
            <DrawRule />
            <PostEntry post={p} withYear />
          </li>
        ))}
      </ol>
      {/* No closing rule: the footer's rule follows (review F14). */}
    </section>
  );
}
