// Shared by the admin editors (projects, posts): unsaved-changes guard, the
// outcome of a save, and the sticky action bar.
import { useEffect, useRef, useState } from "react";
import { useBlocker } from "react-router";

import { fieldId, textButton } from "~/components/admin/fields";
import { formatTime } from "~/lib/admin-types";

export type Intent = "save" | "publish" | "unpublish" | "delete";

export type SaveResult =
  | { ok: true; intent: Intent; message: string }
  | {
      ok: false;
      intent: Intent;
      error: string;
      fields: Record<string, string>;
    };

/** What a successful save means for the live site. */
export function savedMessage(
  intent: Exclude<Intent, "delete">,
  rebuildAt: string | null,
  published: boolean,
) {
  const done = {
    save: "Saved.",
    publish: "Published.",
    unpublish: "Unpublished.",
  }[intent];
  if (rebuildAt) {
    return `${done} The live site rebuilds at ${formatTime(rebuildAt)} and updates a few minutes later.`;
  }
  // A draft save doesn't touch the live site, so there's nothing to rebuild.
  if (intent === "save" && !published) return done;
  return `${done} The live site changes after the next deploy.`;
}

/**
 * Warns before leaving with unsaved edits (in-app links and closing the
 * tab). Call the returned function to leave on purpose, e.g. on delete.
 */
export function useLeaveGuard(dirty: boolean) {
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
  return () => {
    leaving.current = true;
  };
}

/** "metrics.0.source" -> "Figure 1, source", using the editor's names. */
function describePath(path: string, names: Record<string, string>) {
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

const COMMON_NAMES: Record<string, string> = {
  media: "Media",
  seo: "Search",
  srcSet: "srcset",
  href: "URL",
  alt: "alt text",
  src: "image URL",
};

/**
 * The outcome of the last save, focused so it's announced and seen. Errors
 * list each field with a link to it.
 */
export function ResultSummary({
  result,
  names = {},
  fieldFor = (path) => path,
}: {
  result: SaveResult | undefined;
  /** Display names for list paths, e.g. { metrics: "Figure" }. */
  names?: Record<string, string>;
  /** The field to link to for an error path without its own field. */
  fieldFor?: (path: string) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) ref.current?.focus();
  }, [result]);
  const errors = result && !result.ok ? result.fields : {};
  const paths = Object.keys(errors);
  const all = { ...COMMON_NAMES, ...names };

  return (
    <div ref={ref} tabIndex={-1} className="mt-6 outline-none">
      {result?.ok && (
        <p role="status" className="rounded-md border border-rule px-4 py-3">
          {result.message}
        </p>
      )}
      {result && !result.ok && (
        <div role="alert" className="rounded-md border border-accent px-4 py-3">
          <p className="font-medium text-accent">
            {result.intent === "publish"
              ? "Not published yet. "
              : "Not saved. "}
            {result.error}
            {paths.length > 0 && ":"}
          </p>
          {paths.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {paths.map((path) => (
                <li key={path}>
                  <a
                    href={`#${fieldId(fieldFor(path))}`}
                    className="underline underline-offset-2 hover:text-accent"
                  >
                    {describePath(path, all)}: {errors[path]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const primary =
  "inline-flex min-h-11 items-center rounded-md bg-accent px-5 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70";
const secondary =
  "inline-flex min-h-11 items-center rounded-md border border-ink px-5 font-medium transition-colors hover:bg-ink hover:text-paper disabled:opacity-70";

/**
 * Save / publish / delete. The form's submit button saves; for a live item
 * saving is the main action, for a draft publishing is.
 */
export function SaveBar({
  published,
  busy,
  pending,
  dirty,
  noun,
  onToggle,
  onDelete,
}: {
  published: boolean;
  busy: boolean;
  pending: Intent | undefined;
  dirty: boolean;
  /** "project" or "post", for the delete button. */
  noun: string;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-rule bg-paper px-4 py-4">
      <button
        type="submit"
        disabled={busy}
        className={published ? primary : secondary}
      >
        {busy && pending === "save"
          ? "Saving…"
          : published
            ? "Save"
            : "Save draft"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onToggle}
        className={published ? secondary : primary}
      >
        {published ? "Unpublish" : "Save and publish"}
      </button>
      <span className="text-sm text-muted" aria-live="polite">
        {dirty ? "Unsaved changes" : ""}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className={`${textButton} ml-auto`}
      >
        Delete {noun}
      </button>
    </div>
  );
}

/** Copies the Markdown that places this file in the body. */
export function CopyMarkdown({ src, alt }: { src: string; alt: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={textButton}
      onClick={async () => {
        await navigator.clipboard.writeText(`![${alt}](${src})`);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy Markdown"}</span>
    </button>
  );
}
