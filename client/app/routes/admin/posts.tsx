import { useState } from "react";
import { Form, Link, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/posts";
import { DeployStatusPanel } from "~/components/admin/deploy-status";
import { Field } from "~/components/admin/fields";
import { site } from "~/content/site";
import { apiRequest, ApiError } from "~/lib/admin-api";
import {
  formatDate,
  slugify,
  type AdminPost,
  type AdminPostRow,
  type DeployStatus,
} from "~/lib/admin-types";

export function meta() {
  return [
    { title: `Posts · Admin · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientLoader() {
  const [{ posts }, { deploy }] = await Promise.all([
    apiRequest<{ posts: AdminPostRow[] }>("/admin/posts"),
    apiRequest<{ deploy: DeployStatus }>("/admin/deploy"),
  ]);
  return { posts, deploy };
}

// Creates a draft from a title and slug, then opens it for editing.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  if (form.get("intent") === "deploy") {
    await apiRequest("/admin/deploy", { method: "POST" });
    return null;
  }
  try {
    const { post } = await apiRequest<{ post: AdminPost }>("/admin/posts", {
      method: "POST",
      body: { title: form.get("title"), slug: form.get("slug") },
    });
    return redirect(`/admin/posts/${post._id}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return { error: err.message, fields: err.fields };
  }
}

export default function Posts({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { posts } = loaderData;
  const creating = useNavigation().state === "submitting";
  const [title, setTitle] = useState("");
  // Follows the title until edited by hand.
  const [slug, setSlug] = useState<string | null>(null);
  const fields = actionData?.fields ?? {};

  return (
    <>
      <h1 className="font-display text-5xl">Posts</h1>
      <DeployStatusPanel status={loaderData.deploy} />

      {posts.length === 0 ? (
        <p className="mt-6 text-muted">No posts yet.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-xl text-left">
            <thead className="text-sm text-muted">
              <tr className="border-b border-rule">
                <th scope="col" className="py-2 pr-4 font-normal">
                  Title
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  State
                </th>
                <th scope="col" className="py-2 font-normal">
                  Last edited
                </th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p._id} className="border-b border-rule">
                  <td className="py-3 pr-4">
                    <Link
                      to={p._id}
                      className="font-medium underline-offset-4 hover:text-accent hover:underline"
                    >
                      {p.title}
                    </Link>
                    <span className="block text-sm text-muted">
                      /blog/{p.slug}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {p.state === "published" ? "Published" : "Draft"}
                    {p.publishedAt && (
                      <span className="block text-sm text-muted">
                        {formatDate(p.publishedAt)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-sm text-muted">
                    {formatDate(p.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section aria-labelledby="new-post" className="mt-16 max-w-xl">
        <h2 id="new-post" className="font-display text-3xl">
          New post
        </h2>
        <p className="mt-2 text-sm text-muted">
          Starts as a draft. Publishing needs a summary and the body.
        </p>
        <Form method="post" className="mt-6 space-y-5">
          <Field
            path="title"
            label="Title"
            required
            value={title}
            onChange={setTitle}
            error={fields.title}
          />
          <Field
            path="slug"
            label="Slug"
            hint="The page address: /blog/your-slug. Lowercase letters, numbers and hyphens."
            required
            value={slug ?? slugify(title)}
            onChange={setSlug}
            error={fields.slug}
          />
          {/* Field is controlled without a name; submit the values here. */}
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="slug" value={slug ?? slugify(title)} />
          {actionData?.error && (
            <p role="alert" className="text-accent">
              {actionData.error}
            </p>
          )}
          <button
            type="submit"
            disabled={creating}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
          >
            {creating ? "Creating…" : "Create draft"}
          </button>
        </Form>
      </section>
    </>
  );
}
