import { isValidObjectId } from "mongoose";

import { Message } from "../models/message.ts";
import { InputError } from "./admin-common.ts";

const notFound = () => new InputError(404, "Message not found");

/** The inbox: newest first, capped, plus how many are unread. */
export async function listMessages() {
  const [messages, unread] = await Promise.all([
    Message.find().sort({ createdAt: -1 }).limit(500).lean(),
    Message.countDocuments({ read: false }),
  ]);
  return { messages, unread };
}

export async function setRead(id: string, input: unknown) {
  const read = (input as { read?: unknown } | null)?.read;
  if (typeof read !== "boolean") {
    throw new InputError(400, "read must be true or false", {
      read: "Invalid value",
    });
  }
  if (!isValidObjectId(id)) throw notFound();
  const message = await Message.findByIdAndUpdate(
    id,
    { read },
    { new: true },
  ).lean();
  if (!message) throw notFound();
  return message;
}

export async function deleteMessage(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const { deletedCount } = await Message.deleteOne({ _id: id });
  if (!deletedCount) throw notFound();
}
