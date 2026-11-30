import { useEffect, useRef, useState } from "react";
import { Link, redirect, useNavigation, useSubmit } from "react-router";

import type { Route } from "./+types/post-edit";
import {
  CopyMarkdown,
  ResultSummary,
  SaveBar,
  savedMessage,
  useLeaveGuard,
  type Intent,
  type SaveResult,
} from "~/components/admin/editor";
import {
  Field,
  MediaPreview,
  Rows,
  Section,
  textButton,
  UploadButton,
} from "~/components/admin/fields";
import type { Media } from "~/content/types";
import { site } from "~/content/site";
import { apiRequest, ApiError } from "~/lib/admin-api";
import { formatDate, type AdminPost, type PostState } from "~/lib/admin-types";
import { IMAGE_TYPES, uploadFile, VIDEO_TYPES } from "~/lib/uploads";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: `${loaderData?.post.title ?? "Post"} · Admin · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    const { post } = await apiRequest<{ post: AdminPost }>(
      `/admin/posts/${params.id}`,
    );
    return { post };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      throw new Response(null, { status: 404 });
    }
    throw err;
  }
}

export async function clientAction({
  request,
  params,
}: Route.ClientActionArgs): Promise<SaveResult | Response> {
  const { intent, post } = (await request.json()) as {
    intent: Intent;
    post?: Payload;
  };
  const url = `/admin/posts/${params.id}`;
  let rebuildAt: string | null;
  try {
    if (intent === "delete") {
      await apiRequest(url, { method: "DELETE" });
      return redirect("/admin/posts");
    }
    ({ rebuildAt } = await apiRequest<{ rebuildAt: string | null }>(url, {
      method: "PUT",
      body: post,
    }));
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return { ok: false, intent, error: err.message, fields: err.fields };
  }
  return {
    ok: true,
    intent,
    message: savedMessage(intent, rebuildAt, post?.state === "published"),
  };
}

// ---------------------------------------------------------------------------
// Form state: everything as strings while editing, converted on save.

type MediaDraft = Record<
  "src" | "alt" | "width" | "height" | "srcSet" | "poster" | "publicId",
  string
>;
type Draft = {
  slug: string;
  title: string;
  summary: string;
  tags: string;
  media: MediaDraft[];
  body: string;
  seoTitle: string;
  seoDescription: string;
};

const blankMedia: MediaDraft = {
  src: "",
  alt: "",
  width: "",
  height: "",
  srcSet: "",
  poster: "",
  publicId: "",
};

function mediaDraft(m: Media): MediaDraft {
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

function toDraft(p: AdminPost): Draft {
  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary ?? "",
    tags: p.tags.join(", "),
    media: p.media.map(mediaDraft),
    body: p.body ?? "",
    seoTitle: p.seo?.title ?? "",
    seoDescription: p.seo?.description ?? "",
  };
}

type Payload = ReturnType<typeof toPayload>;

// Empty top-level fields become null so clearing a field clears it on the
// server. Media rows are replaced whole; empty values in them are dropped.
function toPayload(d: Draft, state: PostState) {
  const compact = (o: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(o).filter(([, v]) => v !== "" && v !== undefined),
    );
  const num = (s: string) => (s.trim() ? Number(s) : undefined);
  const media = (m: MediaDraft) => {
    const { publicId, ...fields } = m;
    if (Object.values(fields).every((v) => !v.trim())) return null;
    // Keep the upload's id only while the URL still points at that upload.
    const ownsSrc = !!publicId && m.src.includes(`/${publicId}.`);
    return compact({
      publicId: ownsSrc ? publicId : undefined,
      src: m.src.trim(),
      alt: m.alt.trim(),
      width: num(m.width),
      height: num(m.height),
      srcSet: m.srcSet.trim(),
      poster: m.poster.trim(),
    });
  };
  const seo = compact({
    title: d.seoTitle.trim(),
    description: d.seoDescription.trim(),
  });

  return {
    slug: d.slug.trim(),
    title: d.title.trim(),
    summary: d.summary.trim() || null,
    tags: [
      ...new Set(
        d.tags
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
      ),
    ],
    media: d.media.map(media).filter(Boolean),
    body: d.body.trim() ? d.body : null,
    seo: Object.keys(seo).length ? seo : null,
    state,
  };
}

// ---------------------------------------------------------------------------

export default function PostEditRoute({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  // Fresh form state when switching between posts.
  return (
    <Editor
      key={loaderData.post._id}
      post={loaderData.post}
      result={actionData}
    />
  );
}

function Editor({
  post,
  result,
}: {
  post: AdminPost;
  result: SaveResult | undefined;
}) {
  const [draft, setDraft] = useState(() => toDraft(post));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(post)));
  const dirty = JSON.stringify(draft) !== saved;
  const submit = useSubmit();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const pendingIntent = (navigation.json as { intent?: Intent } | undefined)
    ?.intent;
  const errors = result && !result.ok ? result.fields : {};

  // A successful save makes the current form the saved state.
  const lastSubmitted = useRef<string | null>(null);
  useEffect(() => {
    if (result?.ok && lastSubmitted.current) setSaved(lastSubmitted.current);
  }, [result]);

  const allowLeave = useLeaveGuard(dirty);

  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((d) => ({ ...d, [key]: value }));

  function send(intent: Intent) {
    if (intent === "delete") {
      if (!window.confirm(`Delete “${post.title}”? This can't be undone.`)) {
        return;
      }
      allowLeave();
      submit({ intent }, { method: "post", encType: "application/json" });
      return;
    }
    const state: PostState =
      intent === "publish"
        ? "published"
        : intent === "unpublish"
          ? "draft"
          : post.state;
    lastSubmitted.current = JSON.stringify(draft);
    const body = { intent, post: toPayload(draft, state) };
    submit(body as unknown as Parameters<typeof submit>[0], {
      method: "post",
      encType: "application/json",
    });
  }

  const published = post.state === "published";
  const upload = (file: File, onProgress: (f: number) => void) =>
    uploadFile({ kind: "posts", id: post._id }, file, onProgress);

  return (
    <>
      <p>
        <Link to="/admin/posts" className={textButton}>
          ← All posts
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl">{post.title}</h1>
        <p className="text-sm text-muted">
          {published ? "Published" : "Draft"}
          {post.publishedAt &&
            ` · first published ${formatDate(post.publishedAt)}`}
          {` · last saved ${formatDate(post.updatedAt)}`}
          {` · ${post.readingMinutes} min read`}
        </p>
      </div>

      <ResultSummary result={result} names={{ tags: "Tag" }} />

      <form
        className="mt-10 max-w-3xl space-y-12"
        onSubmit={(e) => {
          e.preventDefault();
          send("save");
        }}
      >
        <Section
          title="Basics"
          description="Drafts can be saved with just a title and slug. Publishing needs the summary and the body."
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
            hint={`The page address: /blog/${draft.slug || "…"}. Changing it after publishing breaks old links.`}
            value={draft.slug}
            onChange={set("slug")}
            error={errors.slug}
          />
          <Field
            path="summary"
            label="Summary"
            hint="One or two sentences, shown in the post list and under the title. Up to 240 characters."
            rows={3}
            value={draft.summary}
            onChange={set("summary")}
            error={errors.summary}
          />
          <Field
            path="tags"
            label="Tags"
            hint="Up to 6, separated by commas, e.g. react, performance."
            value={draft.tags}
            onChange={set("tags")}
            error={
              errors.tags ??
              Object.entries(errors).find(([k]) => k.startsWith("tags."))?.[1]
            }
          />
        </Section>

        <Section
          title="Body"
          description="Markdown. An image on its own line becomes a figure; its title becomes the caption. Code blocks use three backticks. Reading time is worked out from the text when you save."
        >
          <Field
            path="body"
            label="Post"
            rows={28}
            mono
            value={draft.body}
            onChange={set("body")}
            error={errors.body}
          />
        </Section>

        <Section
          title="Body media"
          description="Images and videos for the body. Upload one, then paste its Markdown into the body where it should appear. The size stored here prevents layout shift while it loads."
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
                  onUploaded={(m) => patch({ ...mediaDraft(m), alt: row.alt })}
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

        <SaveBar
          published={published}
          busy={busy}
          pending={pendingIntent}
          dirty={dirty}
          noun="post"
          onToggle={() => send(published ? "unpublish" : "publish")}
          onDelete={() => send("delete")}
        />
      </form>
    </>
  );
}
