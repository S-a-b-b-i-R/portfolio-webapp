import { Router } from "express";

import {
  getPublishedProject,
  listPublishedProjects,
} from "../services/projects.ts";

export const projectsRouter = Router();

projectsRouter.get("/", async (_req, res) => {
  res.json({ projects: await listPublishedProjects() });
});

projectsRouter.get("/:slug", async (req, res) => {
  const project = await getPublishedProject(req.params.slug);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json({ project });
});
