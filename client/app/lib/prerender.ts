// With `ssr: false`, every route with a build-time loader must be prerendered
// at least once, or the build fails. When there are no published projects or
// posts, the build prerenders this placeholder slug instead; its loader
// redirects to the list. It can't clash with a real slug, which never
// contains "_". Imported by react-router.config.ts, so no Vite-only imports.
export const EMPTY_SLUG = "_empty";

/** Detail paths for these slugs, or the placeholder when there are none. */
export function detailPaths(base: string, slugs: string[]) {
  return (slugs.length ? slugs : [EMPTY_SLUG]).map((s) => `${base}/${s}`);
}
