import { Router } from "express";

import { getPublicSettings } from "../services/settings.ts";

export const settingsRouter = Router();

settingsRouter.get("/", async (_req, res) => {
  const settings = await getPublicSettings();
  if (!settings) {
    res.status(404).json({ error: "Settings not set up (run npm run seed)" });
    return;
  }
  res.json({ settings });
});
