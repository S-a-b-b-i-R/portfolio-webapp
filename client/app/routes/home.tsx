import type { Route } from "./+types/home";
import { Hero } from "~/components/home/hero";
import { LatestPosts } from "~/components/home/latest-posts";
import { SelectedWork } from "~/components/home/selected-work";
import { site } from "~/content/site";
import { listPosts, listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";

// Build time only. Featured projects are fetched in full: the home page shows
// their figures and a demo clip, not just the card fields. Then the three
// newest posts.
export async function loader() {
  const [all, posts] = await Promise.all([listProjects(), listPosts()]);
  const featured = all.filter((p) => p.featured);
  return {
    projects: await projectViews(featured),
    posts: posts.slice(0, 3),
  };
}

export function meta() {
  const title = `${site.name}, full-stack engineer`;
  return [
    { title },
    { name: "description", content: site.description },
    { property: "og:title", content: title },
    { property: "og:description", content: site.description },
    { property: "og:type", content: "website" },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { projects, posts } = loaderData;

  return (
    <>
      <Hero />
      {projects.length > 0 && <SelectedWork projects={projects} />}
      {posts.length > 0 && <LatestPosts posts={posts} />}
    </>
  );
}
