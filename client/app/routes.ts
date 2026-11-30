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
    route("*", "routes/not-found.tsx"),
  ]),
  // Admin: client-only (clientLoader/clientAction), served by the SPA fallback.
  route("admin/login", "routes/admin/login.tsx"),
  route("admin", "routes/admin/layout.tsx", [
    index("routes/admin/dashboard.tsx"),
    route("projects", "routes/admin/projects.tsx"),
    route("projects/:id", "routes/admin/project-edit.tsx"),
  ]),
] satisfies RouteConfig;
