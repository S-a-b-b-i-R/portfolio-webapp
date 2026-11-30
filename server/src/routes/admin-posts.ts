import { Router } from "express";

import {
  createPost,
  deletePost,
  getPostById,
  listAllPosts,
  signPostUpload,
  updatePost,
} from "../services/admin-posts.ts";
import { onInputError } from "./input-error.ts";

// Mounted under /api/admin, so requireAdmin and requireCsrf already ran.
export const adminPostsRouter = Router();

adminPostsRouter.get("/", async (_req, res) => {
  res.json({ posts: await listAllPosts() });
});

adminPostsRouter.post("/", async (req, res) => {
  res.status(201).json({ post: await createPost(req.body) });
});

adminPostsRouter.get("/:id", async (req, res) => {
  res.json({ post: await getPostById(req.params.id) });
});

adminPostsRouter.put("/:id", async (req, res) => {
  res.json(await updatePost(req.params.id, req.body));
});

adminPostsRouter.delete("/:id", async (req, res) => {
  res.json(await deletePost(req.params.id));
});

// Signs one direct-to-Cloudinary upload for this post's folder.
adminPostsRouter.post("/:id/uploads", async (req, res) => {
  res.json({ upload: await signPostUpload(req.params.id) });
});

adminPostsRouter.use(onInputError);
