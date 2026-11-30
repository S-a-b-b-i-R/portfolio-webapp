import type { ProjectCard, PublicProject } from "~/content/types";
import { getProject } from "~/lib/api.server";
import type { ProjectView } from "~/lib/project-view";

/** Full views for these cards, in the same order (build time only). */
export async function projectViews(cards: ProjectCard[]) {
  const views = await Promise.all(
    cards.map(async (card) => {
      const p = await getProject(card.slug);
      return p ? toProjectView(p) : null;
    }),
  );
  return views.filter((v) => v !== null);
}

/** Alt text of each Markdown image/video in the body, by src. */
function altBySrc(body: string) {
  const alts = new Map<string, string>();
  for (const [, alt, src] of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) {
    alts.set(src!, alt!);
  }
  return alts;
}

const count = (n: number, one: string, many: string) =>
  n > 0 ? `${n} ${n === 1 ? one : many}` : null;

function toProjectView(p: PublicProject): ProjectView {
  const alts = altBySrc(p.body);
  const videos = p.media.filter((m) => m.src.endsWith(".mp4"));
  const diagrams = p.media.length - videos.length;
  const first = videos[0];

  // The card image, then stills from up to two demo clips.
  const sheets = [
    { ...p.thumbnail },
    ...videos
      .filter((v) => v.poster)
      .slice(0, 2)
      .map((v) => ({ src: v.poster!, width: v.width, height: v.height })),
  ].map(({ src, srcSet, width, height }: ProjectView["sheets"][number]) => ({
    src,
    srcSet,
    width,
    height,
  }));

  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    period: p.period,
    status: p.status,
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
