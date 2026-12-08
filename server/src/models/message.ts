import { model, Schema, type InferSchemaType } from "mongoose";

import { EMAIL, text } from "./fields.ts";

// No line breaks: the name goes into the email subject.
const SINGLE_LINE = /^[^\r\n]*$/;

// Contact form submissions. Saved before the email is sent, so a failed
// email never loses a message. Admin only; never in a public response. No
// IP address or user agent is stored.
const messageSchema = new Schema(
  {
    name: { ...text(100), match: SINGLE_LINE },
    email: { ...text(254), lowercase: true, match: EMAIL },
    message: text(5000),
    read: { type: Boolean, default: false },
    /** The notification email: not tried yet, sent, failed, or no Resend. */
    emailStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "skipped"],
      default: "pending",
      required: true,
    },
    /** Why the email failed (Resend's message), for the admin inbox. */
    emailError: String,
  },
  { timestamps: true },
);

// The inbox lists newest first.
messageSchema.index({ createdAt: -1 });

export type MessageDoc = InferSchemaType<typeof messageSchema>;
export const Message = model("Message", messageSchema);

/** What a visitor may send. */
export const MESSAGE_INPUT_FIELDS = ["name", "email", "message"] as const;
