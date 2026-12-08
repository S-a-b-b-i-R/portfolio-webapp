import { Router } from "express";

import {
  deleteMessage,
  listMessages,
  setRead,
} from "../services/admin-messages.ts";
import { onInputError } from "./input-error.ts";

// Mounted under /api/admin: requireAdmin and requireCsrf already ran.
export const adminMessagesRouter = Router();

adminMessagesRouter.get("/", async (_req, res) => {
  res.json(await listMessages());
});

adminMessagesRouter.patch("/:id", async (req, res) => {
  res.json({ message: await setRead(req.params.id, req.body) });
});

adminMessagesRouter.delete("/:id", async (req, res) => {
  await deleteMessage(req.params.id);
  res.status(204).end();
});

adminMessagesRouter.use(onInputError);
