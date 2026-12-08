import { emailConfigured, sendEmail } from "../lib/resend.ts";
import { Message, MESSAGE_INPUT_FIELDS } from "../models/message.ts";
import { pickFields, saveOrThrow } from "./admin-common.ts";

/**
 * Saves a contact message, then emails it. The save is what counts: if the
 * email fails, the message is still in the admin inbox, marked as such.
 * A filled-in honeypot field ("website", hidden from people) is accepted
 * and dropped, so bots see the same success a person does.
 */
export async function submitMessage(input: unknown) {
  const body = (input ?? {}) as Record<string, unknown>;
  if (typeof body.website === "string" && body.website.trim()) return;

  const doc = new Message(pickFields(input, MESSAGE_INPUT_FIELDS));
  await saveOrThrow(doc);

  // Required fields, so set once the save succeeded.
  const { name, email, message } = doc as unknown as Record<
    (typeof MESSAGE_INPUT_FIELDS)[number],
    string
  >;

  if (!emailConfigured()) {
    doc.emailStatus = "skipped";
  } else {
    try {
      await sendEmail({
        subject: `Portfolio message from ${name}`,
        text: `${message}\n\n— ${name} <${email}>\n\nSent from the contact form. Reply to this email to answer them.`,
        replyTo: email,
      });
      doc.emailStatus = "sent";
    } catch (err) {
      doc.emailStatus = "failed";
      doc.emailError = (err instanceof Error ? err.message : String(err)).slice(
        0,
        300,
      );
      console.warn("Contact email failed:", doc.emailError);
    }
  }
  // The message is already saved; a failure here only loses the status.
  await doc
    .save()
    .catch((err) => console.error("Could not record email status:", err));
}
