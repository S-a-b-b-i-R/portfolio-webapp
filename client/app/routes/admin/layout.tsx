import { Form, Link, NavLink, Outlet, redirect } from "react-router";

import type { Route } from "./+types/layout";
import { site } from "~/content/site";
import { logout, requireSession } from "~/lib/admin-api";

export function meta() {
  return [
    { title: `Admin · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

// Client-only: the API enforces auth on every admin endpoint; this just
// sends signed-out visitors to the login page.
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { admin } = await requireSession(request);
  return { email: admin.email };
}

// Sign out (the header form posts here).
export async function clientAction() {
  await logout();
  return redirect("/admin/login");
}

export function HydrateFallback() {
  return (
    <p className="mx-auto max-w-6xl px-4 py-24 text-muted sm:px-8">
      Connecting to the server…
    </p>
  );
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-rule">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-8">
            <p className="font-display text-2xl leading-none">Admin</p>
            <nav aria-label="Admin" className="flex gap-6">
              {[
                { to: "/admin/projects", label: "Projects" },
                { to: "/admin/posts", label: "Posts" },
                { to: "/admin/messages", label: "Messages" },
                { to: "/admin/settings", label: "Settings" },
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline aria-[current=page]:underline"
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="text-muted">{loaderData.email}</span>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              View site
            </Link>
            <Form method="post" action="/admin">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline"
              >
                Sign out
              </button>
            </Form>
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-8"
      >
        <Outlet />
      </main>
    </div>
  );
}
