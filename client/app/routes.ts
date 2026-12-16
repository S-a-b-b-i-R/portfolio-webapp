import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  // Public pages: prerendered, with the site header and footer.
  layout("routes/public-layout.tsx", [
    index("routes/home.tsx"),
    route("projects", "routes/projects.tsx"),
    route("projects/:slug", "routes/project.tsx"),
    route("blog", "routes/blog.tsx"),
    route("blog/:slug", "routes/post.tsx"),
    route("about", "routes/about.tsx"),
    route("contact", "routes/contact.tsx"),
    route("colophon", "routes/colophon.tsx"),
    // Prototype of design direction A (branch proto/business-walk only).
    route("walk", "routes/walk.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
  // Static XML files, prerendered (lib/feeds.server.ts).
  route("sitemap.xml", "routes/sitemap.ts"),
  route("rss.xml", "routes/rss.ts"),
  // What the command palette lists (lib/palette.ts).
  route("palette.json", "routes/palette-json.ts"),
  // Admin: client-only (clientLoader/clientAction), served by the SPA fallback.
  route("admin/login", "routes/admin/login.tsx"),
  route("admin", "routes/admin/layout.tsx", [
    index("routes/admin/dashboard.tsx"),
    route("projects", "routes/admin/projects.tsx"),
    route("projects/:id", "routes/admin/project-edit.tsx"),
    route("posts", "routes/admin/posts.tsx"),
    route("posts/:id", "routes/admin/post-edit.tsx"),
    route("messages", "routes/admin/messages.tsx"),
    route("settings", "routes/admin/settings.tsx"),
  ]),
] satisfies RouteConfig;
