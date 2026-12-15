import type { Route } from "./+types/home";
import { Hero } from "~/components/home/hero";
import { LatestPosts } from "~/components/home/latest-posts";
import { proofProject } from "~/components/home/proof-card";
import { GetInTouch } from "~/components/home/get-in-touch";
import { SelectedWork } from "~/components/home/selected-work";
import { site } from "~/content/site";
import { getSettings, listPosts, listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";
import { heroOf, roleInSentence } from "~/lib/settings";

// Build time only. Featured projects are fetched in full: the home page shows
// their figures and a demo clip, not just the card fields. Then the three
// newest posts.
export async function loader() {
  const [settings, all, posts] = await Promise.all([
    getSettings(),
    listProjects(),
    listPosts(),
  ]);
  const featured = all.filter((p) => p.featured);
  return {
    settings,
    projects: await projectViews(featured),
    posts: posts.slice(0, 3),
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const { settings } = loaderData;
  const { description } = settings;
  const title = `${site.name}, ${roleInSentence(settings)}`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { settings, projects, posts } = loaderData;
  const proof = proofProject(projects);
  // The figure on the hero's proof card isn't repeated in Selected work.
  const inHero = heroOf(settings).proofCard ? proof?.slug : undefined;

  return (
    <>
      <Hero settings={settings} proof={proof} />
      {projects.length > 0 && (
        <SelectedWork projects={projects} inHero={inHero} />
      )}
      {posts.length > 0 && <LatestPosts posts={posts} />}
      <GetInTouch
        n={1 + Number(projects.length > 0) + Number(posts.length > 0)}
        availability={
          settings.availability.open ? settings.availability.text : undefined
        }
      />
    </>
  );
}
