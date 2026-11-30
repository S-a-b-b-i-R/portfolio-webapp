import type { Route } from "./+types/home";
import { Hero } from "~/components/home/hero";
import {
  SelectedWork,
  type WorkProject,
} from "~/components/home/selected-work";
import { site } from "~/content/site";
import type { PublicProject } from "~/content/types";
import { getProject, listProjects } from "~/lib/api.server";

// Build time only. Featured projects are fetched in full: the home page shows
// their figures and a demo clip, not just the card fields.
export async function loader() {
  const featured = (await listProjects()).filter((p) => p.featured);
  const projects = await Promise.all(
    featured.map(async (card) => {
      const p = await getProject(card.slug);
      return p ? toWork(p) : null;
    }),
  );
  return { projects: projects.filter((p) => p !== null) };
}

/** Alt text of each Markdown image/video in the body, by src. */
function altBySrc(body: string) {
  const alts = new Map<string, string>();
  for (const [, alt, src] of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) {
    alts.set(src!, alt!);
  }
  return alts;
}

function toWork(p: PublicProject): WorkProject {
  const alts = altBySrc(p.body);
  const videos = p.media.filter((m) => m.src.endsWith(".mp4"));
  const diagrams = p.media.length - videos.length;
  const first = videos[0];

  const sheets = [
    p.thumbnail,
    ...videos
      .filter((v) => v.poster)
      .slice(0, 2)
      .map((v) => ({ src: v.poster!, width: v.width, height: v.height })),
  ].map(({ src, srcSet, width, height }: WorkProject["sheets"][number]) => ({
    src,
    srcSet,
    width,
    height,
  }));

  const count = (n: number, one: string, many: string) =>
    n > 0 ? `${n} ${n === 1 ? one : many}` : null;

  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    period: p.period,
    stack: p.stack,
    sheets,
    contents: [
      "Case study",
      count(videos.length, "demo", "demos"),
      count(diagrams, "diagram", "diagrams"),
    ]
      .filter(Boolean)
      .join(" · "),
    metrics: p.metrics.map(({ value, label }) => ({ value, label })),
    demo: first && {
      src: first.src,
      poster: first.poster,
      width: first.width,
      height: first.height,
      label: alts.get(first.src) ?? `${p.title} demo`,
    },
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
  const { projects } = loaderData;

  return (
    <>
      <Hero />
      {projects.length > 0 && <SelectedWork projects={projects} />}
    </>
  );
}
