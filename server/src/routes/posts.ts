import { Router } from "express";

import { getPublishedPost, listPublishedPosts } from "../services/posts.ts";

export const postsRouter = Router();

postsRouter.get("/", async (_req, res) => {
  res.json({ posts: await listPublishedPosts() });
});

postsRouter.get("/:slug", async (req, res) => {
  const post = await getPublishedPost(req.params.slug);
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  res.json({ post });
});
