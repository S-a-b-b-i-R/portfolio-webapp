import { useEffect, useRef, useState } from "react";
import { useNavigation, useSubmit } from "react-router";

import type { Route } from "./+types/settings";
import { DeployStatusPanel } from "~/components/admin/deploy-status";
import {
  ResultSummary,
  savedMessage,
  useLeaveGuard,
  type SaveResult,
} from "~/components/admin/editor";
import { Field, Rows, Section } from "~/components/admin/fields";
import { site } from "~/content/site";
import type { SiteSettings } from "~/content/types";
import { apiRequest, ApiError } from "~/lib/admin-api";
import { formatDate, type DeployStatus } from "~/lib/admin-types";

type AdminSettings = SiteSettings & { updatedAt: string };

export function meta() {
  return [
    { title: `Settings · Admin · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientLoader() {
  const [{ settings }, { deploy }] = await Promise.all([
    // null until the first save (or npm run seed).
    apiRequest<{ settings: AdminSettings | null }>("/admin/settings"),
    apiRequest<{ deploy: DeployStatus }>("/admin/deploy"),
  ]);
  return { settings, deploy };
}

export async function clientAction({
  request,
}: Route.ClientActionArgs): Promise<SaveResult | null> {
  // "Rebuild site now" (DeployStatusPanel) posts a form; saving sends JSON.
  if (!request.headers.get("content-type")?.includes("json")) {
    await apiRequest("/admin/deploy", { method: "POST" });
    return null;
  }
  const body = await request.json();
  try {
    const { rebuildAt, changed } = await apiRequest<{
      rebuildAt: string | null;
      changed: boolean;
    }>("/admin/settings", { method: "PUT", body });
    return {
      ok: true,
      intent: "save",
      message: changed
        ? savedMessage("save", rebuildAt, true)
        : "Nothing changed.",
    };
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return {
      ok: false,
      intent: "save",
      error: err.message,
      fields: err.fields,
    };
  }
}

// ---------------------------------------------------------------------------
// Form state: strings while editing, converted on save.

type Draft = {
  title: string;
  role: string;
  description: string;
  open: boolean;
  short: string;
  text: string;
  resumeUrl: string;
  email: string;
  profiles: { label: string; href: string }[];
};

function toDraft(s: AdminSettings | null): Draft {
  return {
    title: s?.title ?? "",
    role: s?.role ?? "",
    description: s?.description ?? "",
    open: s?.availability.open ?? false,
    short: s?.availability.short ?? "",
    text: s?.availability.text ?? "",
    resumeUrl: s?.resumeUrl ?? "",
    email: s?.email ?? "",
    profiles: s?.profiles.map(({ label, href }) => ({ label, href })) ?? [],
  };
}

// Empty optional fields become null so clearing a field clears it. The
// availability object is replaced whole, so leaving a key out clears it.
function toPayload(d: Draft) {
  const short = d.short.trim();
  const text = d.text.trim();
  return {
    title: d.title.trim(),
    role: d.role.trim(),
    description: d.description.trim(),
    availability: {
      open: d.open,
      ...(short && { short }),
      ...(text && { text }),
    },
    resumeUrl: d.resumeUrl.trim() || null,
    email: d.email.trim(),
    profiles: d.profiles.map((p) => ({
      label: p.label.trim(),
      href: p.href.trim(),
    })),
  };
}

/**
 * Drops profile rows left completely blank, before sending, so the server's
 * error paths (profiles.N) count the same rows as the form.
 */
const withoutBlankRows = (d: Draft): Draft => ({
  ...d,
  profiles: d.profiles.filter((p) => p.label.trim() || p.href.trim()),
});

// ---------------------------------------------------------------------------

export default function SettingsRoute({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { settings, deploy } = loaderData;
  const [draft, setDraft] = useState(() => toDraft(settings));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(settings)));
  const dirty = JSON.stringify(draft) !== saved;
  const submit = useSubmit();
  const navigation = useNavigation();
  const saving = navigation.state !== "idle" && !!navigation.json;
  const result = actionData ?? undefined;
  const errors = result && !result.ok ? result.fields : {};

  // A successful save makes the current form the saved state.
  const lastSubmitted = useRef<string | null>(null);
  useEffect(() => {
    if (result?.ok && lastSubmitted.current) setSaved(lastSubmitted.current);
  }, [result]);

  useLeaveGuard(dirty);

  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((d) => ({ ...d, [key]: value }));

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl">Settings</h1>
        {settings && (
          <p className="text-sm text-muted">
            Last saved {formatDate(settings.updatedAt)}
          </p>
        )}
      </div>
      <p className="mt-2 max-w-2xl text-muted">
        Shown on the home and About pages. Saving a change rebuilds the live
        site.
      </p>
      <DeployStatusPanel status={deploy} />

      <ResultSummary
        result={result}
        names={{ profiles: "Profile", availability: "Availability" }}
        // An error on the whole list (e.g. too many) links to its first row.
        fieldFor={(path) => (path === "profiles" ? "profiles.0.label" : path)}
      />

      <form
        className="mt-10 max-w-3xl space-y-12"
        onSubmit={(e) => {
          e.preventDefault();
          const sent = withoutBlankRows(draft);
          setDraft(sent);
          lastSubmitted.current = JSON.stringify(sent);
          submit(toPayload(sent), {
            method: "post",
            encType: "application/json",
          });
        }}
      >
        <Section title="Availability">
          <div className="flex items-center gap-3">
            <input
              id="f-availability-open"
              type="checkbox"
              checked={draft.open}
              onChange={(e) => set("open")(e.target.checked)}
              className="size-5 accent-accent"
            />
            <label htmlFor="f-availability-open" className="font-medium">
              Open to work
            </label>
          </div>
          <Field
            path="availability.short"
            label="Short status"
            hint="The rotating badge and the metadata strip. Up to 30 characters (what fits on the badge), e.g. “Open to roles from Jan 2027”."
            required={draft.open}
            value={draft.short}
            onChange={set("short")}
            error={errors["availability.short"]}
          />
          <Field
            path="availability.text"
            label="Full sentence"
            hint="Under the role on the home page and on About. Up to 200 characters."
            required={draft.open}
            rows={2}
            value={draft.text}
            onChange={set("text")}
            error={errors["availability.text"]}
          />
        </Section>

        <Section title="Introduction">
          <Field
            path="title"
            label="Role (short)"
            hint="The metadata strip and the home page title. Up to 40 characters."
            required
            value={draft.title}
            onChange={set("title")}
            error={errors.title}
          />
          <Field
            path="role"
            label="Role sentence"
            hint="One sentence under your name on the home page. Up to 200 characters."
            required
            rows={2}
            value={draft.role}
            onChange={set("role")}
            error={errors.role}
          />
          <Field
            path="description"
            label="Search description"
            hint="The home page's description in search results and link previews. Up to 160 characters."
            required
            rows={2}
            value={draft.description}
            onChange={set("description")}
            error={errors.description}
          />
        </Section>

        <Section title="Contact and links">
          <Field
            path="email"
            label="Public email"
            hint="Shown on the About page; every “Get in touch” link mails it."
            type="email"
            required
            value={draft.email}
            onChange={set("email")}
            error={errors.email}
          />
          <Field
            path="resumeUrl"
            label="Resume URL"
            hint="A site path such as /resume.pdf, or an https:// link. Leave empty to hide the Resume buttons."
            value={draft.resumeUrl}
            onChange={set("resumeUrl")}
            error={errors.resumeUrl}
          />
          <Rows
            path="profiles"
            itemLabel="Profile"
            rows={draft.profiles}
            onChange={set("profiles")}
            blank={{ label: "", href: "" }}
            errors={errors}
            columns={[
              { key: "label", label: "Label", hint: "e.g. GitHub" },
              { key: "href", label: "URL (https://)", type: "url" },
            ]}
          />
        </Section>

        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-rule bg-paper px-4 py-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <span className="text-sm text-muted" aria-live="polite">
            {dirty ? "Unsaved changes" : ""}
          </span>
        </div>
      </form>
    </>
  );
}
