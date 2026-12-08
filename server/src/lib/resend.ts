// Sends email through Resend's HTTP API (no SDK). The key never leaves the
// server and is never logged.
import { config } from "../config.ts";

export const emailConfigured = () =>
  Boolean(config.resend.apiKey && config.resend.to);

/** Sends a plain-text email to CONTACT_TO. Throws with Resend's reason. */
export async function sendEmail({
  subject,
  text,
  replyTo,
}: {
  subject: string;
  text: string;
  replyTo: string;
}) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.resend.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: config.resend.from,
      to: [config.resend.to],
      reply_to: replyTo,
      subject,
      text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw new Error(`Resend ${res.status}: ${body?.message ?? res.statusText}`);
  }
}
