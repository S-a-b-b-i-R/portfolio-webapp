import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";

import { config } from "./config.ts";
import { dbState } from "./db.ts";
import { projectsRouter } from "./routes/projects.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const db = dbState();
    res.status(db === "up" ? 200 : 503).json({ ok: db === "up", db });
  });

  // Everything below needs the database.
  app.use("/api", (_req, res, next) => {
    if (dbState() === "up") return next();
    res.status(503).json({ error: "Service unavailable" });
  });
  app.use("/api/projects", projectsRouter);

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
