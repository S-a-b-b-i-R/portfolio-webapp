// Build-time access to the API, for loaders and the prerender list. Runs in
// Node during `react-router build` (and the dev server); never shipped to the
// browser. Imports are relative because react-router.config.ts loads this.
import type {
  PostCard,
  ProjectCard,
  PublicPost,
  PublicProject,
  SiteSettings,
} from "../content/types";

const ATTEMPTS = 3;
// Render's free plan sleeps when idle; waking takes up to about a minute.
const ATTEMPT_TIMEOUT_MS = 75_000;
const RETRY_DELAY_MS = 5_000;

function apiBase() {
  const url = process.env.BUILD_API_URL?.trim();
  if (url) return url.replace(/\/+$/, "");
  if (process.env.CI || process.env.VERCEL) {
    throw new Error(
      "BUILD_API_URL is not set. Add it in the Vercel project settings (the API's public URL).",
    );
  }
  return "http://localhost:4000";
}

class NotFound extends Error {}

async function apiGet<T>(path: string): Promise<T> {
  const url = `${apiBase()}/api${path}`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      if (res.status === 404) throw new NotFound(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof NotFound) throw err;
      lastError = err;
      if (attempt < ATTEMPTS) {
        console.warn(
          `API request failed (${attempt}/${ATTEMPTS}), retrying: ${url}`,
        );
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }
  // Fails the build: prerendered pages must never be built from missing data.
  throw new Error(`API unreachable at ${url} (BUILD_API_URL)`, {
    cause: lastError,
  });
}

let settings: Promise<SiteSettings> | undefined;

/** Site-wide details from the admin's Settings. Fetched once per build. */
export function getSettings() {
  settings ??= apiGet<{ settings: SiteSettings }>("/settings").then(
    (r) => r.settings,
  );
  return settings;
}

let projectList: Promise<ProjectCard[]> | undefined;

/** Published projects, featured first. Fetched once per build. */
export function listProjects() {
  projectList ??= apiGet<{ projects: ProjectCard[] }>("/projects").then(
    (r) => r.projects,
  );
  return projectList;
}

/** A published project, or null if there is none with this slug. */
export async function getProject(slug: string) {
  const r = await apiGetOrNull<{ project: PublicProject }>(
    `/projects/${encodeURIComponent(slug)}`,
  );
  return r?.project ?? null;
}

let postList: Promise<PostCard[]> | undefined;

/** Published posts, newest first. Fetched once per build. */
export function listPosts() {
  postList ??= apiGet<{ posts: PostCard[] }>("/posts").then((r) => r.posts);
  return postList;
}

/** A published post, or null if there is none with this slug. */
export async function getPost(slug: string) {
  const r = await apiGetOrNull<{ post: PublicPost }>(
    `/posts/${encodeURIComponent(slug)}`,
  );
  return r?.post ?? null;
}

async function apiGetOrNull<T>(path: string) {
  try {
    return await apiGet<T>(path);
  } catch (err) {
    if (err instanceof NotFound) return null;
    throw err;
  }
}
