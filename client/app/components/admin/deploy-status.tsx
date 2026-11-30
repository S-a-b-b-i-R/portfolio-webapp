import { useEffect } from "react";
import { useFetcher, useRevalidator } from "react-router";

import { formatDate, formatTime, type DeployStatus } from "~/lib/admin-types";

const when = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

/** Live-site rebuild state, with a manual "Rebuild site now". */
export function DeployStatusPanel({ status }: { status: DeployStatus }) {
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const busy = fetcher.state !== "idle";

  // While a rebuild is scheduled, refresh so the panel moves on by itself.
  useEffect(() => {
    if (!status.pending || status.lastError) return;
    const id = setInterval(() => {
      if (revalidator.state === "idle") void revalidator.revalidate();
    }, 15_000);
    return () => clearInterval(id);
  }, [status.pending, status.lastError, revalidator]);

  let text: string;
  if (!status.configured) {
    text =
      "Automatic rebuilds are off (no deploy hook set on the API). Published changes go live when the site is redeployed on Vercel.";
  } else if (status.lastError) {
    text = `The last rebuild failed: ${status.lastError}. Published changes aren't live yet.`;
  } else if (status.pending && status.dueAt) {
    text = `Live site rebuild scheduled for ${formatTime(status.dueAt)}; changes are live a few minutes after that.`;
  } else if (status.lastTriggeredAt) {
    text = `Live site last rebuilt ${when(status.lastTriggeredAt)}.`;
  } else {
    text = "The live site is up to date.";
  }

  return (
    <div
      className={`mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-md border px-4 py-3 ${status.lastError ? "border-accent" : "border-rule"}`}
    >
      <p
        role={status.lastError ? "alert" : "status"}
        className={status.lastError ? "text-accent" : undefined}
      >
        {text}
      </p>
      {status.configured && (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="deploy" />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-md border border-ink px-4 text-sm font-medium transition-colors hover:bg-ink hover:text-paper disabled:opacity-70"
          >
            {busy ? "Starting rebuild…" : "Rebuild site now"}
          </button>
        </fetcher.Form>
      )}
    </div>
  );
}
