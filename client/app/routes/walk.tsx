import { Link } from "react-router";

import type { Route } from "./+types/walk";
import { Arrow } from "~/components/arrow";
import { ContactButton, ResumeButton } from "~/components/cta";
import { Figures } from "~/components/figures";
import { PostEntry } from "~/components/post-entry";
import { BusinessWalk } from "~/components/walk/business-walk";
import { site } from "~/content/site";
import { getSettings, listPosts, listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";

// Prototype of design direction A (branch proto/business-walk): the home
// page as a walk along the business's production line. Not linked, not in
// the sitemap, not indexed. Hero, the warehouse (work), the counter
// (writing), then the line again; About and Contact stations come later.
export async function loader() {
  const [settings, all, posts] = await Promise.all([
    getSettings(),
    listProjects(),
    listPosts(),
  ]);
  return {
    settings,
    projects: await projectViews(all.filter((p) => p.featured)),
    posts: posts.slice(0, 3),
  };
}

export function meta() {
  return [
    { title: `Prototype: a walk through a business · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

const more =
  "group inline-flex min-h-11 items-center gap-3 font-medium text-accent";
const moreText = "underline-offset-4 group-hover:underline";
const moreArrow =
  "size-4 transition-transform duration-500 ease-out-expo motion-safe:group-hover:translate-x-1";

export default function Walk({ loaderData }: Route.ComponentProps) {
  const { settings, projects, posts } = loaderData;
  const [first, last] = site.nameLines;
  const p = projects[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <BusinessWalk
        hero={
          <div className="pt-10 lg:pt-0">
            <h1 className="font-display text-[clamp(4.5rem,min(16vw,22svh),12.5rem)] leading-[0.82] tracking-[-0.02em] lg:text-[clamp(5rem,min(10vw,22svh),9.5rem)]">
              <span className="block">{first}</span>
              <span className="block pl-[0.55em] italic">{last}</span>
            </h1>
            <p className="mt-8 max-w-md font-display text-title">
              I build the software a business runs on.{" "}
              <em className="text-accent">Walk through one.</em>
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ContactButton />
              {settings.resumeUrl && <ResumeButton href={settings.resumeUrl} />}
            </div>
          </div>
        }
        stations={[
          {
            index: 0,
            body: p ? (
              <article aria-labelledby="work-heading">
                <h2
                  id="work-heading"
                  className="font-display text-display leading-none"
                >
                  Selected work
                </h2>
                <p className="mt-10 meta text-muted">
                  {p.id} · {p.period}
                </p>
                <h3 className="mt-2 font-display text-title">
                  <Link
                    to={`/projects/${p.slug}`}
                    className="hover:text-accent"
                  >
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-4 max-w-xl text-lg leading-normal">
                  {p.summary}
                </p>
                {p.metrics.length > 0 && (
                  <Figures
                    className="mt-8"
                    figures={p.metrics.slice(0, 3)}
                    sourceHref={(i) => `/projects/${p.slug}#source-${i + 1}`}
                  />
                )}
                <Link to={`/projects/${p.slug}`} className={`mt-6 ${more}`}>
                  <span className={moreText}>Read the case study</span>
                  <Arrow className={moreArrow} />
                </Link>
              </article>
            ) : null,
          },
          {
            index: 1,
            body: (
              <section aria-labelledby="writing-heading">
                <h2
                  id="writing-heading"
                  className="font-display text-display leading-none"
                >
                  Writing
                </h2>
                <ol className="mt-8">
                  {posts.map((post) => (
                    <li key={post.slug} className="border-t border-rule">
                      <PostEntry post={post} withYear />
                    </li>
                  ))}
                </ol>
                <Link to="/blog" className={more}>
                  <span className={moreText}>All posts</span>
                  <Arrow className={moreArrow} />
                </Link>
              </section>
            ),
          },
        ]}
        close={
          <div className="max-w-2xl">
            <h2 className="font-display text-title">
              The prototype stops here.
            </h2>
            <p className="mt-4 text-lg leading-normal text-muted">
              Next on the line: the approvals desk (About) and dispatch
              (Contact).
            </p>
            <Link to="/" className={`mt-6 ${more}`}>
              <span className={moreText}>Back to the current home page</span>
              <Arrow className={moreArrow} />
            </Link>
          </div>
        }
      />
    </div>
  );
}
