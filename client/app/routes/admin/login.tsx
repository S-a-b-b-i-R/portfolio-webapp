import { useEffect, useState } from "react";
import { Form, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/login";
import { HomeMark } from "~/components/home-mark";
import { site } from "~/content/site";
import { ApiError, login, safeNext } from "~/lib/admin-api";
import { checkEmail } from "~/lib/validate";

type Field = "email" | "password";
const FIELD_ORDER: Field[] = ["email", "password"];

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
  const fields: Partial<Record<Field, string>> = {};
  const emailError = checkEmail(email);
  if (emailError) fields.email = emailError;
  if (!password) fields.password = "Enter your password.";
  if (fields.email || fields.password) return { fields, error: undefined };
  try {
    await login(email, password);
  } catch (err) {
    return {
      fields,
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

  const [showPassword, setShowPassword] = useState(false);
  const fields = actionData?.fields ?? {};

  // After a failed check, put the cursor in the first field to fix; its
  // message is read out with it (aria-describedby).
  useEffect(() => {
    const first = FIELD_ORDER.find((f) => actionData?.fields[f]);
    if (first) document.getElementById(first)?.focus();
  }, [actionData]);

  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-16"
    >
      <HomeMark />
      <h1 className="font-display text-5xl">Sign in</h1>

      {/* noValidate: errors are written under each field instead of the
          browser's bubbles, which fade and leave only a coloured border. */}
      <Form method="post" noValidate className="mt-10 space-y-6">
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
            {...errorProps("email", fields)}
            className={`${field} mt-2`}
          />
          <FieldError name="email" fields={fields} />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              {...errorProps("password", fields)}
              className={`${field} pr-20`}
            />
            {/* Text, not an eye icon: says what it does in both states. */}
            <button
              type="button"
              aria-controls="password"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 right-0 inline-flex min-w-11 items-center px-3 text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {showPassword ? "Hide" : "Show"}
              <span className="sr-only"> password</span>
            </button>
          </div>
          <FieldError name="password" fields={fields} />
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

type FieldErrors = Partial<Record<Field, string>>;

const field =
  "block min-h-11 w-full rounded-md border border-muted bg-paper px-3 aria-invalid:border-accent";

/** Marks a field invalid and ties its message to it. */
const errorProps = (name: Field, fields: FieldErrors) =>
  fields[name]
    ? { "aria-invalid": true, "aria-describedby": `${name}-error` }
    : {};

function FieldError({ name, fields }: { name: Field; fields: FieldErrors }) {
  if (!fields[name]) return null;
  return (
    <p id={`${name}-error`} className="mt-1.5 text-sm text-accent">
      <span className="sr-only">Error: </span>
      {fields[name]}
    </p>
  );
}
