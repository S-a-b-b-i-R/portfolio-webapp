import { useEffect, useId, useRef, useState } from "react";

type Fields = { name: string; email: string; message: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;
type State =
  | { status: "idle" | "sending" }
  | { status: "sent"; name: string }
  | {
      status: "error";
      error: string;
      fields: FieldErrors;
    };

const LIMITS = { name: 100, email: 254, message: 5000 } as const;

// A full box (border-muted is over 3:1 against paper in both themes).
// Focus replaces the global offset outline with the field's own border in
// the accent, thickened to 2px by an inset ring, so it hugs the box.
const control =
  "mt-2 block w-full rounded-md border border-muted bg-paper px-3.5 py-2.5 text-lg transition-colors hover:border-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-inset aria-invalid:border-accent";

/**
 * Posts to /api/contact (same origin: the static host forwards /api). The
 * API saves the message before emailing it, so a 201 means it's stored.
 * Needs JavaScript; the page offers the email address as the fallback.
 */
export function ContactForm({ email }: { email: string }) {
  const [state, setState] = useState<State>({ status: "idle" });
  // The API sleeps when idle; say so if the first request is slow.
  const [slow, setSlow] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "error") summary.current?.focus();
    if (state.status === "sent") done.current?.focus();
  }, [state]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "sending") return;
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(
      ["name", "email", "message", "website"].map((k) => [
        k,
        String(form.get(k) ?? ""),
      ]),
    );
    setState({ status: "sending" });
    const timer = setTimeout(() => setSlow(true), 4000);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setState({ status: "sent", name: body.name!.trim() });
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        fields?: FieldErrors;
      } | null;
      const error =
        res.status >= 502 && res.status <= 504
          ? "The server is starting up (it sleeps when idle). Try again in a minute."
          : (data?.error ?? "Something went wrong.");
      setState({ status: "error", error, fields: data?.fields ?? {} });
    } catch {
      setState({
        status: "error",
        error: "Couldn't reach the server. Check your connection.",
        fields: {},
      });
    } finally {
      clearTimeout(timer);
      setSlow(false);
    }
  }

  if (state.status === "sent") {
    return (
      <div ref={done} tabIndex={-1} role="status" className="outline-none">
        <h2 className="font-display text-title">Message sent</h2>
        <p className="mt-4 max-w-[58ch] text-[1.0625rem] leading-[1.7]">
          Thanks{state.name ? `, ${state.name}` : ""}. It's in my inbox, and
          I'll reply to the address you gave.
        </p>
        <button
          type="button"
          onClick={() => setState({ status: "idle" })}
          className="mt-6 inline-flex min-h-11 items-center text-accent underline underline-offset-4 hover:text-ink"
        >
          Send another message
        </button>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fields : {};
  const sending = state.status === "sending";

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {state.status === "error" && (
        <div
          ref={summary}
          tabIndex={-1}
          role="alert"
          className="border-l-2 border-accent py-1 pl-4 outline-none"
        >
          <p className="font-medium">Not sent. {state.error}</p>
          <p className="mt-1 text-muted">
            You can also email{" "}
            <a href={`mailto:${email}`} className="underline hover:text-accent">
              {email}
            </a>
            .
          </p>
        </div>
      )}

      <Input name="name" label="Name" autoComplete="name" error={errors.name} />
      <Input
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        hint="Only used to reply to you."
        error={errors.email}
      />
      <Input name="message" label="Message" rows={8} error={errors.message} />

      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-6 font-medium text-paper transition-colors hover:bg-ink disabled:opacity-70"
        >
          {sending ? "Sending…" : "Send message"}
        </button>
        <p aria-live="polite" className="text-sm text-muted">
          {sending && slow
            ? "Waking the server up; the first message can take up to a minute."
            : ""}
        </p>
      </div>
    </form>
  );
}

function Input({
  name,
  label,
  hint,
  error,
  rows,
  type = "text",
  autoComplete,
}: {
  name: keyof Fields;
  label: string;
  hint?: string;
  error?: string;
  rows?: number;
  type?: "text" | "email";
  autoComplete?: string;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const props = {
    id,
    name,
    required: true,
    maxLength: LIMITS[name],
    "aria-invalid": error ? true : undefined,
    "aria-describedby":
      [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {rows ? (
        <textarea {...props} rows={rows} className={`${control} resize-y`} />
      ) : (
        <input
          {...props}
          type={type}
          autoComplete={autoComplete}
          className={control}
        />
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
