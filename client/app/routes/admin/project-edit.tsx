import { useEffect, useRef, useState } from "react";
import {
  Link,
  redirect,
  useBlocker,
  useNavigation,
  useSubmit,
} from "react-router";

import type { Route } from "./+types/project-edit";
import {
  Field,
  fieldId,
  MediaPreview,
  Rows,
  Section,
  textButton,
  UploadButton,
} from "~/components/admin/fields";
import type { Media } from "~/content/types";
import { site } from "~/content/site";
import { apiRequest, ApiError } from "~/lib/admin-api";
import { IMAGE_TYPES, uploadFile, VIDEO_TYPES } from "~/lib/uploads";
import {
  formatDate,
  formatTime,
  type AdminProject,
  type ProjectState,
} from "~/lib/admin-types";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    {
      title: `${loaderData?.project.title ?? "Project"} · Admin · ${site.name}`,
    },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    const { project } = await apiRequest<{ project: AdminProject }>(
      `/admin/projects/${params.id}`,
    );
    return { project };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      throw new Response(null, { status: 404 });
    }
    throw err;
  }
}

type Intent = "save" | "publish" | "unpublish" | "delete";

export async function clientAction({
  request,
  params,
}: Route.ClientActionArgs) {
  const { intent, project } = (await request.json()) as {
    intent: Intent;
    project?: Payload;
  };
  const url = `/admin/projects/${params.id}`;
  let rebuildAt: string | null;
  try {
    if (intent === "delete") {
      await apiRequest(url, { method: "DELETE" });
      return redirect("/admin/projects");
    }
    ({ rebuildAt } = await apiRequest<{ rebuildAt: string | null }>(url, {
      method: "PUT",
      body: project,
    }));
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return {
      ok: false as const,
      intent,
      error: err.message,
      fields: err.fields,
    };
  }
  const done = {
    save: "Saved.",
    publish: "Published.",
    unpublish: "Unpublished.",
  }[intent];
  // A draft save doesn't touch the live site, so there's nothing to rebuild.
  const live = !rebuildAt
    ? intent === "save" && project?.state !== "published"
      ? ""
      : " The live site changes after the next deploy."
    : ` The live site rebuilds at ${formatTime(rebuildAt)} and updates a few minutes later.`;
  return { ok: true as const, intent, message: done + live };
}

// ---------------------------------------------------------------------------
// Form state: everything as strings while editing, converted on save.

type ImageDraft = Record<
  "src" | "alt" | "width" | "height" | "srcSet" | "publicId",
  string
>;
type MediaDraft = ImageDraft & { poster: string };
type Draft = {
  slug: string;
  title: string;
  summary: string;
  role: string;
  period: string;
  status: string;
  stack: string;
  links: { label: string; href: string }[];
  featured: boolean;
  order: string;
  cover: ImageDraft;
  thumbnail: ImageDraft;
  metrics: { value: string; label: string; source: string }[];
  media: MediaDraft[];
  body: string;
  seoTitle: string;
  seoDescription: string;
};

const blankImage: ImageDraft = {
  src: "",
  alt: "",
  width: "",
  height: "",
  srcSet: "",
  publicId: "",
};
const blankMedia: MediaDraft = { ...blankImage, poster: "" };

function imageDraft(m?: Media): MediaDraft {
  if (!m) return { ...blankMedia };
  return {
    src: m.src,
    alt: m.alt ?? "",
    width: String(m.width ?? ""),
    height: String(m.height ?? ""),
    srcSet: m.srcSet ?? "",
    poster: m.poster ?? "",
    publicId: m.publicId ?? "",
  };
}

function toDraft(p: AdminProject): Draft {
  const image = (m?: Media) => {
    const { poster: _poster, ...rest } = imageDraft(m);
    return rest;
  };
  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary ?? "",
    role: p.role ?? "",
    period: p.period ?? "",
    status: p.status ?? "",
    stack: p.stack.join("\n"),
    links: p.links.map((l) => ({ ...l })),
    featured: p.featured,
    order: String(p.order),
    cover: image(p.cover),
    thumbnail: image(p.thumbnail),
    metrics: p.metrics.map((m) => ({ ...m })),
    media: p.media.map(imageDraft),
    body: p.body ?? "",
    seoTitle: p.seo?.title ?? "",
    seoDescription: p.seo?.description ?? "",
  };
}

type Payload = ReturnType<typeof toPayload>;

// Empty top-level fields become null so clearing a field clears it on the
// server (an omitted key would keep the old value). Inside images and rows,
// empty values are dropped; those are replaced whole.
function toPayload(d: Draft, state: ProjectState) {
  const text = (s: string) => (s.trim() ? s.trim() : null);
  const num = (s: string) => (s.trim() ? Number(s) : undefined);
  const compact = (o: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(o).filter(([, v]) => v !== "" && v !== undefined),
    );
  const media = (m: Partial<MediaDraft>) => {
    const { publicId, ...fields } = m;
    if (Object.values(fields).every((v) => !v?.trim())) return null;
    // Keep the upload's id only while the URL still points at that upload
    // (it's what deleting the project uses to remove the file).
    const ownsSrc = !!publicId && !!m.src?.includes(`/${publicId}.`);
    return compact({
      publicId: ownsSrc ? publicId : undefined,
      src: m.src?.trim(),
      alt: m.alt?.trim(),
      width: num(m.width ?? ""),
      height: num(m.height ?? ""),
      srcSet: m.srcSet?.trim(),
      poster: m.poster?.trim(),
    });
  };
  const seo = compact({
    title: d.seoTitle.trim(),
    description: d.seoDescription.trim(),
  });

  return {
    slug: d.slug.trim(),
    title: d.title.trim(),
    summary: text(d.summary),
    role: text(d.role),
    period: text(d.period),
    status: text(d.status),
    stack: d.stack
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    links: d.links.map((l) =>
      compact({ label: l.label.trim(), href: l.href.trim() }),
    ),
    featured: d.featured,
    order: Number(d.order) || 0,
    cover: media(d.cover),
    thumbnail: media(d.thumbnail),
    metrics: d.metrics.map((m) =>
      compact({
        value: m.value.trim(),
        label: m.label.trim(),
        source: m.source.trim(),
      }),
    ),
    media: d.media.map(media).filter(Boolean),
    body: d.body.trim() ? d.body : null,
    seo: Object.keys(seo).length ? seo : null,
    state,
  };
}

/** "metrics.0.source" -> "Metric 1, source". */
function describePath(path: string) {
  const names: Record<string, string> = {
    links: "Link",
    metrics: "Figure",
    media: "Media",
    seo: "Search",
    srcSet: "srcset",
    href: "URL",
    alt: "alt text",
    src: "image URL",
  };
  const parts = path.split(".");
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    const next = parts[i + 1];
    if (next !== undefined && /^\d+$/.test(next)) {
      out.push(`${names[part] ?? part} ${Number(next) + 1}`);
      i++;
    } else {
      out.push(names[part] ?? part);
    }
  }
  const text = out.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------------------

export default function ProjectEditRoute({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  // Fresh form state when switching between projects.
  return (
    <Editor
      key={loaderData.project._id}
      project={loaderData.project}
      result={actionData}
    />
  );
}

function Editor({
  project,
  result,
}: {
  project: AdminProject;
  result: Route.ComponentProps["actionData"];
}) {
  const [draft, setDraft] = useState(() => toDraft(project));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(project)));
  const dirty = JSON.stringify(draft) !== saved;
  const submit = useSubmit();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const pendingIntent = (navigation.json as { intent?: Intent } | undefined)
    ?.intent;
  const errors = result && !result.ok ? result.fields : {};
  const summaryRef = useRef<HTMLDivElement>(null);

  // A successful save makes the current form the saved state.
  const lastSubmitted = useRef<string | null>(null);
  useEffect(() => {
    if (!result) return;
    if (result.ok && lastSubmitted.current) setSaved(lastSubmitted.current);
    // Move focus to the outcome so it's announced and visible.
    summaryRef.current?.focus();
  }, [result]);

  // Warn before leaving with unsaved edits (in-app links and the tab).
  const leaving = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !leaving.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("You have unsaved changes. Leave without saving?")) {
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((d) => ({ ...d, [key]: value }));
  const setImage =
    (key: "cover" | "thumbnail", field: keyof ImageDraft) => (value: string) =>
      setDraft((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));

  function send(intent: Intent) {
    if (intent === "delete") {
      if (!window.confirm(`Delete “${project.title}”? This can't be undone.`)) {
        return;
      }
      leaving.current = true;
      submit({ intent }, { method: "post", encType: "application/json" });
      return;
    }
    const state: ProjectState =
      intent === "publish"
        ? "published"
        : intent === "unpublish"
          ? "draft"
          : project.state;
    lastSubmitted.current = JSON.stringify(draft);
    // Plain JSON data; its inferred type (Record<string, unknown> from the
    // image helpers) just isn't assignable to React Router's JsonValue.
    const body = { intent, project: toPayload(draft, state) };
    submit(body as unknown as Parameters<typeof submit>[0], {
      method: "post",
      encType: "application/json",
    });
  }

  const published = project.state === "published";
  const errorPaths = Object.keys(errors);

  const upload = (file: File, onProgress: (f: number) => void) =>
    uploadFile(project._id, file, onProgress);
  // After an upload the alt text is what's left to write.
  const focusField = (path: string) =>
    requestAnimationFrame(() =>
      document.getElementById(fieldId(path))?.focus(),
    );

  const imageFields = (key: "cover" | "thumbnail", hint: string) => (
    <div className="space-y-4">
      {errors[key] && (
        <p className="text-sm text-accent">Image: {errors[key]}</p>
      )}
      <p className="text-sm text-muted">{hint}</p>
      <div className="flex flex-wrap items-end gap-4">
        <MediaPreview src={draft[key].src} />
        <UploadButton
          label={draft[key].src ? "Replace image" : "Upload image"}
          accept={IMAGE_TYPES}
          upload={upload}
          onUploaded={(m) => {
            setDraft((d) => {
              const { poster: _poster, ...image } = imageDraft(m);
              return { ...d, [key]: { ...image, alt: d[key].alt } };
            });
            focusField(`${key}.alt`);
          }}
        />
      </div>
      <Field
        path={`${key}.src`}
        label="Image URL"
        hint="Filled in by the upload. Or a site path like /projects/x/cover.webp."
        value={draft[key].src}
        onChange={setImage(key, "src")}
        error={errors[`${key}.src`]}
      />
      <Field
        path={`${key}.alt`}
        label="Alt text"
        hint="What the image shows, for people who can't see it."
        value={draft[key].alt}
        onChange={setImage(key, "alt")}
        error={errors[`${key}.alt`]}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          path={`${key}.width`}
          label="Width (px)"
          type="number"
          value={draft[key].width}
          onChange={setImage(key, "width")}
          error={errors[`${key}.width`]}
        />
        <Field
          path={`${key}.height`}
          label="Height (px)"
          type="number"
          value={draft[key].height}
          onChange={setImage(key, "height")}
          error={errors[`${key}.height`]}
        />
      </div>
      <Field
        path={`${key}.srcSet`}
        label="srcset (optional)"
        hint="Responsive sizes, e.g. /a-480.webp 480w, /a-944.webp 944w"
        value={draft[key].srcSet}
        onChange={setImage(key, "srcSet")}
        error={errors[`${key}.srcSet`]}
      />
    </div>
  );

  return (
    <>
      <p>
        <Link to="/admin/projects" className={textButton}>
          ← All projects
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl">{project.title}</h1>
        <p className="text-sm text-muted">
          {published ? "Published" : "Draft"}
          {project.publishedAt &&
            ` · first published ${formatDate(project.publishedAt)}`}
          {` · last saved ${formatDate(project.updatedAt)}`}
        </p>
      </div>

      <div ref={summaryRef} tabIndex={-1} className="mt-6 outline-none">
        {result?.ok && (
          <p role="status" className="rounded-md border border-rule px-4 py-3">
            {result.message}
          </p>
        )}
        {result && !result.ok && (
          <div
            role="alert"
            className="rounded-md border border-accent px-4 py-3"
          >
            <p className="font-medium text-accent">
              {result.intent === "publish"
                ? "Not published yet. "
                : "Not saved. "}
              {result.error}
              {errorPaths.length > 0 && ":"}
            </p>
            {errorPaths.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {errorPaths.map((path) => (
                  <li key={path}>
                    <a
                      href={`#${fieldId(
                        // A missing image has no field of its own.
                        path === "cover" || path === "thumbnail"
                          ? `${path}.src`
                          : path,
                      )}`}
                      className="underline underline-offset-2 hover:text-accent"
                    >
                      {describePath(path)}: {errors[path]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <form
        className="mt-10 max-w-3xl space-y-12"
        onSubmit={(e) => {
          e.preventDefault();
          send("save");
        }}
      >
        <Section
          title="Basics"
          description="Drafts can be saved with just a title and slug. Publishing needs the summary, role, period, status, both images and the body."
        >
          <Field
            path="title"
            label="Title"
            required
            value={draft.title}
            onChange={set("title")}
            error={errors.title}
          />
          <Field
            path="slug"
            label="Slug"
            required
            hint={`The page address: /projects/${draft.slug || "…"}. Changing it after publishing breaks old links.`}
            value={draft.slug}
            onChange={set("slug")}
            error={errors.slug}
          />
          <Field
            path="summary"
            label="Summary"
            hint="One sentence under the title, also used on project cards. Up to 160 characters."
            rows={2}
            value={draft.summary}
            onChange={set("summary")}
            error={errors.summary}
          />
          <div className="grid items-end gap-5 sm:grid-cols-2">
            <Field
              path="role"
              label="Role"
              value={draft.role}
              onChange={set("role")}
              error={errors.role}
            />
            <Field
              path="period"
              label="When"
              hint="e.g. November 2026, three weeks"
              value={draft.period}
              onChange={set("period")}
              error={errors.period}
            />
          </div>
          <Field
            path="status"
            label="Status"
            hint="Shown on the page, e.g. “Early sales”."
            value={draft.status}
            onChange={set("status")}
            error={errors.status}
          />
          <Field
            path="stack"
            label="Stack"
            hint="One technology per line."
            rows={5}
            value={draft.stack}
            onChange={set("stack")}
            error={errors.stack}
          />
          <div className="grid items-end gap-5 sm:grid-cols-2">
            <Field
              path="order"
              label="Order"
              type="number"
              hint="Lower numbers come first."
              value={draft.order}
              onChange={set("order")}
              error={errors.order}
            />
            <div className="flex items-end">
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => set("featured")(e.target.checked)}
                  className="size-5 accent-accent"
                />
                Featured on the home page
              </label>
            </div>
          </div>
        </Section>

        <Section title="Cover">
          {imageFields(
            "cover",
            "The large image at the top of the case study (hidden on phones).",
          )}
        </Section>

        <Section title="Thumbnail">
          {imageFields(
            "thumbnail",
            "The image on project cards (home page and project list).",
          )}
        </Section>

        <Section
          title="Figures"
          description="Every figure needs a source: where the number comes from and when it was counted."
        >
          <Rows
            path="metrics"
            itemLabel="Figure"
            rows={draft.metrics}
            onChange={set("metrics")}
            blank={{ value: "", label: "", source: "" }}
            errors={errors}
            columns={[
              { key: "value", label: "Value", hint: "e.g. 548" },
              {
                key: "label",
                label: "Label",
                hint: "e.g. automated backend tests",
              },
              { key: "source", label: "Source", rows: 2 },
            ]}
          />
        </Section>

        <Section
          title="Links"
          description="External links, shown next to “Get in touch”. HTTPS only."
        >
          <Rows
            path="links"
            itemLabel="Link"
            rows={draft.links}
            onChange={set("links")}
            blank={{ label: "", href: "" }}
            errors={errors}
            columns={[
              { key: "label", label: "Label" },
              { key: "href", label: "URL", type: "url" },
            ]}
          />
        </Section>

        <Section
          title="Body"
          description="Markdown. An image on its own line becomes a figure; its title becomes the caption. Links to .mp4 files play as videos."
        >
          <Field
            path="body"
            label="Case study"
            rows={24}
            mono
            value={draft.body}
            onChange={set("body")}
            error={errors.body}
          />
        </Section>

        <Section
          title="Body media"
          description="Images and videos for the body. Upload one, then paste its Markdown into the body where it should appear. The size and poster stored here prevent layout shift while they load."
        >
          <Rows
            path="media"
            itemLabel="Media"
            rows={draft.media}
            onChange={set("media")}
            blank={{ ...blankMedia }}
            errors={errors}
            extra={(row, patch) => (
              <div className="flex flex-wrap items-end gap-4">
                <MediaPreview src={row.src} poster={row.poster} />
                <UploadButton
                  label={row.src ? "Replace file" : "Upload image or video"}
                  accept={`${IMAGE_TYPES},${VIDEO_TYPES}`}
                  upload={upload}
                  onUploaded={(m) => patch({ ...imageDraft(m), alt: row.alt })}
                />
                {row.src && <CopyMarkdown src={row.src} alt={row.alt} />}
              </div>
            )}
            columns={[
              { key: "src", label: "URL (as written in the body)" },
              { key: "poster", label: "Poster (videos)" },
              { key: "width", label: "Width (px)", type: "number" },
              { key: "height", label: "Height (px)", type: "number" },
              { key: "alt", label: "Alt text (optional)" },
              { key: "srcSet", label: "srcset (optional)" },
            ]}
          />
        </Section>

        <Section
          title="Search"
          description="Optional. Defaults to the title and summary."
        >
          <Field
            path="seo.title"
            label="Page title"
            hint="Up to 70 characters."
            value={draft.seoTitle}
            onChange={set("seoTitle")}
            error={errors["seo.title"]}
          />
          <Field
            path="seo.description"
            label="Description"
            hint="Up to 160 characters."
            rows={2}
            value={draft.seoDescription}
            onChange={set("seoDescription")}
            error={errors["seo.description"]}
          />
        </Section>

        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-rule bg-paper px-4 py-4">
          <button
            type="submit"
            disabled={busy}
            className={
              published
                ? "inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
                : "inline-flex min-h-11 items-center rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper disabled:opacity-70"
            }
          >
            {busy && pendingIntent === "save"
              ? "Saving…"
              : published
                ? "Save"
                : "Save draft"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => send(published ? "unpublish" : "publish")}
            className={
              published
                ? "inline-flex min-h-11 items-center rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper disabled:opacity-70"
                : "inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
            }
          >
            {published ? "Unpublish" : "Save and publish"}
          </button>
          <span className="text-sm text-muted" aria-live="polite">
            {dirty ? "Unsaved changes" : ""}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => send("delete")}
            className={`${textButton} ml-auto`}
          >
            Delete project
          </button>
        </div>
      </form>
    </>
  );
}

/** Copies the Markdown that places this file in the body. */
function CopyMarkdown({ src, alt }: { src: string; alt: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={textButton}
      onClick={async () => {
        await navigator.clipboard.writeText(`![${alt}](${src})`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy Markdown"}</span>
    </button>
  );
}
