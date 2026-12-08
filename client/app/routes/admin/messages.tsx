import { useFetcher } from "react-router";

import type { Route } from "./+types/messages";
import { textButton } from "~/components/admin/fields";
import { site } from "~/content/site";
import { apiRequest, ApiError } from "~/lib/admin-api";
import { formatDate, formatTime, type AdminMessage } from "~/lib/admin-types";

export function meta() {
  return [
    { title: `Messages · Admin · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export async function clientLoader() {
  return apiRequest<{ messages: AdminMessage[]; unread: number }>(
    "/admin/messages",
  );
}

// Mark read / unread, or delete. Each message posts through its own fetcher,
// so the page stays put; the list reloads afterwards.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const id = String(form.get("id"));
  const intent = form.get("intent");
  try {
    if (intent === "delete") {
      await apiRequest(`/admin/messages/${id}`, { method: "DELETE" });
    } else {
      await apiRequest(`/admin/messages/${id}`, {
        method: "PATCH",
        body: { read: intent === "read" },
      });
    }
    return { ok: true as const };
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return { ok: false as const, error: err.message };
  }
}

export default function Messages({ loaderData }: Route.ComponentProps) {
  const { messages, unread } = loaderData;

  return (
    <>
      <h1 className="font-display text-5xl">Messages</h1>
      <p className="mt-2 text-muted">
        {messages.length === 0
          ? "No messages yet. They arrive from the contact page."
          : `${unread} unread of ${messages.length}. Reply opens your email app.`}
      </p>

      {messages.length > 0 && (
        <ol className="mt-10 max-w-3xl">
          {messages.map((m) => (
            <li key={m._id}>
              <MessageItem message={m} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function MessageItem({ message: m }: { message: AdminMessage }) {
  const fetcher = useFetcher<typeof clientAction>();
  const busy = fetcher.state !== "idle";
  // Optimistic: show the state being saved.
  const pending = fetcher.formData?.get("intent");
  const read =
    pending === "read" ? true : pending === "unread" ? false : m.read;
  if (pending === "delete") return null;

  const reply = `mailto:${m.email}?subject=${encodeURIComponent("Re: your message")}`;

  return (
    <article
      aria-labelledby={`m-${m._id}`}
      className="border-t border-rule py-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={`m-${m._id}`} className="text-lg">
          {!read && (
            <span className="mr-2 inline-block size-2 rounded-full bg-accent align-middle">
              <span className="sr-only">Unread: </span>
            </span>
          )}
          <span className={read ? "" : "font-semibold"}>{m.name}</span>{" "}
          <span className="text-sm break-all text-muted">{m.email}</span>
        </h2>
        <p className="text-sm text-muted">
          <time dateTime={m.createdAt}>
            {formatDate(m.createdAt)}, {formatTime(m.createdAt)}
          </time>
        </p>
      </div>

      <EmailStatus message={m} />

      <p className="mt-4 break-words whitespace-pre-wrap">{m.message}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6">
        <a href={reply} className={textButton}>
          Reply
        </a>
        <fetcher.Form method="post">
          <input type="hidden" name="id" value={m._id} />
          <button
            type="submit"
            name="intent"
            value={read ? "unread" : "read"}
            disabled={busy}
            className={textButton}
          >
            {read ? "Mark as unread" : "Mark as read"}
          </button>
        </fetcher.Form>
        <fetcher.Form
          method="post"
          onSubmit={(e) => {
            if (!window.confirm(`Delete the message from ${m.name}?`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={m._id} />
          <button
            type="submit"
            name="intent"
            value="delete"
            disabled={busy}
            className={textButton}
          >
            Delete
          </button>
        </fetcher.Form>
      </div>
      {fetcher.data && !fetcher.data.ok && (
        <p role="alert" className="mt-2 text-sm text-accent">
          {fetcher.data.error}
        </p>
      )}
    </article>
  );
}

function EmailStatus({ message: m }: { message: AdminMessage }) {
  if (m.emailStatus === "sent") return null;
  const text = {
    failed: `The email notification failed${m.emailError ? ` (${m.emailError})` : ""}. Nothing is lost: the message is here.`,
    skipped:
      "Not emailed: Resend isn't set up on the API (RESEND_API_KEY, CONTACT_TO).",
    pending: "The email notification didn't finish sending.",
  }[m.emailStatus];
  return (
    <p
      className={`mt-2 text-sm ${m.emailStatus === "failed" ? "text-accent" : "text-muted"}`}
    >
      {text}
    </p>
  );
}
