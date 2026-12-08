import { Router } from "express";

import { getSettings, updateSettings } from "../services/admin-settings.ts";
import { onInputError } from "./input-error.ts";

// Mounted under /api/admin: requireAdmin and requireCsrf already ran.
export const adminSettingsRouter = Router();

adminSettingsRouter.get("/", async (_req, res) => {
  res.json({ settings: await getSettings() });
});

adminSettingsRouter.put("/", async (req, res) => {
  res.json(await updateSettings(req.body));
});

adminSettingsRouter.use(onInputError);
