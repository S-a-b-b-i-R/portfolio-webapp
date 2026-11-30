import { Router } from "express";

import {
  createProject,
  deleteProject,
  getProjectById,
  listAllProjects,
  signProjectUpload,
  updateProject,
} from "../services/admin-projects.ts";
import { onInputError } from "./input-error.ts";

// Mounted under /api/admin, so requireAdmin and requireCsrf already ran.
export const adminProjectsRouter = Router();

adminProjectsRouter.get("/", async (_req, res) => {
  res.json({ projects: await listAllProjects() });
});

adminProjectsRouter.post("/", async (req, res) => {
  res.status(201).json({ project: await createProject(req.body) });
});

adminProjectsRouter.get("/:id", async (req, res) => {
  res.json({ project: await getProjectById(req.params.id) });
});

adminProjectsRouter.put("/:id", async (req, res) => {
  res.json(await updateProject(req.params.id, req.body));
});

adminProjectsRouter.delete("/:id", async (req, res) => {
  res.json(await deleteProject(req.params.id));
});

// Signs one direct-to-Cloudinary upload for this project's folder.
adminProjectsRouter.post("/:id/uploads", async (req, res) => {
  res.json({ upload: await signProjectUpload(req.params.id) });
});

adminProjectsRouter.use(onInputError);
