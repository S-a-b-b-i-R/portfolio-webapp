import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";

import { dbState } from "./db.ts";
import { projectsRouter } from "./routes/projects.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const db = dbState();
    res.status(db === "up" ? 200 : 503).json({ ok: db === "up", db });
  });
  app.use("/api/projects", projectsRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express 5 forwards rejected promises from async handlers here.
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  };
  app.use(onError);

  return app;
}
