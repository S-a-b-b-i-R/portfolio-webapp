import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";

import { config } from "./config.ts";
import { dbState } from "./db.ts";
import { sameOriginOnly } from "./middleware/auth.ts";
import { adminRouter } from "./routes/admin.ts";
import { authRouter } from "./routes/auth.ts";
import { contactRouter } from "./routes/contact.ts";
import { postsRouter } from "./routes/posts.ts";
import { projectsRouter } from "./routes/projects.ts";
import { settingsRouter } from "./routes/settings.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    const db = dbState();
    res.status(db === "up" ? 200 : 503).json({ ok: db === "up", db });
  });

  // Everything below needs the database.
  app.use("/api", (_req, res, next) => {
    if (dbState() === "up") return next();
    res.status(503).json({ error: "Service unavailable" });
  });
  app.use("/api", sameOriginOnly);
  app.use("/api/projects", projectsRouter);
  app.use("/api/posts", postsRouter);
  app.use("/api/settings", settingsRouter);
  app.use("/api/contact", contactRouter);

  // Per-user responses: never cached by the browser or a proxy.
  app.use(["/api/auth", "/api/admin"], (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api/auth", authRouter);
  app.use("/api/admin", adminRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express 5 forwards rejected promises from async handlers here.
  const onError: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err);
    const status = Number(err?.status ?? err?.statusCode) || 500;
    if (status >= 500) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
      return;
    }
    // 4xx from body-parser etc.: malformed JSON (400), body too large (413).
    res
      .status(status)
      .json({ error: err.expose ? err.message : "Bad request" });
  };
  app.use(onError);

  return app;
}
