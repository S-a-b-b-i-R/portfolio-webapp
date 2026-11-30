import type { Route } from "./+types/home";
import { Hero } from "~/components/home/hero";
import { SelectedWork } from "~/components/home/selected-work";
import { site } from "~/content/site";
import { listProjects } from "~/lib/api.server";
import { projectViews } from "~/lib/project-view.server";

// Build time only. Featured projects are fetched in full: the home page shows
// their figures and a demo clip, not just the card fields.
export async function loader() {
  const featured = (await listProjects()).filter((p) => p.featured);
  return { projects: await projectViews(featured) };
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
  const { projects } = loaderData;

  return (
    <>
      <Hero />
      {projects.length > 0 && <SelectedWork projects={projects} />}
    </>
  );
}
