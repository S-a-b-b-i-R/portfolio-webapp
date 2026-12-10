// sitemap.xml and rss.xml, built from the API at build time and prerendered
// as static files (routes/sitemap.ts, routes/rss.ts).
import { site } from "~/content/site";
import { listPosts, listProjects } from "~/lib/api.server";

const xmlEscapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => xmlEscapes[c]!);
}

const abs = (path: string) => `${site.url}${path}`;

function xmlResponse(body: string, type: string) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, {
    headers: { "Content-Type": `${type}; charset=utf-8` },
  });
}

export async function sitemap() {
  const [projects, posts] = await Promise.all([listProjects(), listPosts()]);
  const urls: { path: string; lastmod?: string }[] = [
    { path: "/" },
    { path: "/projects" },
    ...projects.map((p) => ({
      path: `/projects/${p.slug}`,
      lastmod: p.publishedAt,
    })),
    { path: "/blog" },
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, lastmod: p.publishedAt })),
    { path: "/about" },
    { path: "/contact" },
    { path: "/colophon" },
  ];
  const entries = urls.map(({ path, lastmod }) => {
    const mod = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : "";
    return `  <url><loc>${esc(abs(path))}</loc>${mod}</url>`;
  });
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`,
    "application/xml",
  );
}

// Same title as the autodiscovery link in root.tsx.
const RSS_TITLE = `Blog · ${site.name}`;

export async function rss() {
  const posts = await listPosts();
  const items = posts.map((p) => {
    const url = esc(abs(`/blog/${p.slug}`));
    return [
      "    <item>",
      `      <title>${esc(p.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>`,
      `      <description>${esc(p.summary)}</description>`,
      ...p.tags.map((t) => `      <category>${esc(t)}</category>`),
      "    </item>",
    ].join("\n");
  });
  const latest = posts[0]?.publishedAt;
  return xmlResponse(
    [
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
      "  <channel>",
      `    <title>${esc(RSS_TITLE)}</title>`,
      `    <link>${esc(abs("/blog"))}</link>`,
      `    <atom:link href="${esc(abs("/rss.xml"))}" rel="self" type="application/rss+xml" />`,
      `    <description>${esc(`Writing by ${site.name} on building software.`)}</description>`,
      "    <language>en</language>",
      latest
        ? `    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>`
        : "",
      ...items,
      "  </channel>",
      "</rss>",
    ]
      .filter(Boolean)
      .join("\n"),
    "application/rss+xml",
  );
}
