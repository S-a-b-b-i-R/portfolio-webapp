import { Router, type ErrorRequestHandler } from "express";

import {
  createProject,
  deleteProject,
  getProjectById,
  InputError,
  listAllProjects,
  signProjectUpload,
  updateProject,
} from "../services/admin-projects.ts";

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
  res.json({ project: await updateProject(req.params.id, req.body) });
});

adminProjectsRouter.delete("/:id", async (req, res) => {
  await deleteProject(req.params.id);
  res.status(204).end();
});

// Signs one direct-to-Cloudinary upload for this project's folder.
adminProjectsRouter.post("/:id/uploads", async (req, res) => {
  res.json({ upload: await signProjectUpload(req.params.id) });
});

const onInputError: ErrorRequestHandler = (err, _req, res, next) => {
  if (!(err instanceof InputError)) return next(err);
  res.status(err.status).json({ error: err.message, fields: err.fields });
};
adminProjectsRouter.use(onInputError);
