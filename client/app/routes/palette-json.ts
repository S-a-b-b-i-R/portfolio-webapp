// Resource route, prerendered to build/client/palette.json: what the command
// palette lists beyond the fixed pages (lib/palette.ts). Public data only.
import { getSettings, listPosts, listProjects } from "~/lib/api.server";
import type { PaletteData } from "~/lib/palette";

export async function loader() {
  const [projects, posts, settings] = await Promise.all([
    listProjects(),
    listPosts(),
    getSettings(),
  ]);
  const data: PaletteData = {
    projects: projects.map(({ slug, title }) => ({ slug, title })),
    posts: posts.map(({ slug, title, publishedAt }) => ({
      slug,
      title,
      publishedAt,
    })),
    email: settings.email,
    resumeUrl: settings.resumeUrl,
    profiles: settings.profiles,
  };
  return Response.json(data);
}
