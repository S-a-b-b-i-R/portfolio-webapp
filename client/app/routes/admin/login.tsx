import { useEffect, useState } from "react";
import { Form, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/login";
import { HomeMark } from "~/components/home-mark";
import { site } from "~/content/site";
import { ApiError, login, safeNext } from "~/lib/admin-api";

export function meta() {
  return [
    { title: `Sign in · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  try {
    await login(email, password);
  } catch (err) {
    return {
      error: err instanceof ApiError ? err.message : "Something went wrong.",
    };
  }
  return redirect(safeNext(new URL(request.url).searchParams.get("next")));
}

export default function Login({ actionData }: Route.ComponentProps) {
  const submitting = useNavigation().state === "submitting";

  // The API sleeps when idle; explain a slow first sign-in.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!submitting) return;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [submitting]);

  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-16"
    >
      <HomeMark />
      <h1 className="font-display text-5xl">Sign in</h1>

      <Form method="post" className="mt-10 space-y-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className="mt-2 block min-h-11 w-full rounded-md border border-muted bg-paper px-3"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2 block min-h-11 w-full rounded-md border border-muted bg-paper px-3"
          />
        </div>

        {actionData?.error && (
          <p role="alert" className="text-accent">
            {actionData.error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        <p aria-live="polite" className="min-h-6 text-sm text-muted">
          {slow && "The server is waking up. This can take up to a minute."}
        </p>
      </Form>
    </main>
  );
}
