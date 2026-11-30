import { Router } from "express";

import { deployNow, deployStatus } from "../services/deploy.ts";

// Mounted under /api/admin: requireAdmin and requireCsrf already ran.
export const adminDeployRouter = Router();

adminDeployRouter.get("/", async (_req, res) => {
  res.json({ deploy: await deployStatus() });
});

// "Rebuild site now": triggers immediately, then reports the outcome.
adminDeployRouter.post("/", async (_req, res) => {
  await deployNow();
  res.json({ deploy: await deployStatus() });
});
