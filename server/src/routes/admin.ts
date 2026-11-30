import { Router } from "express";

import { requireAdmin, requireCsrf } from "../middleware/auth.ts";
import { adminProjectsRouter } from "./admin-projects.ts";

// Every admin endpoint goes through this router, so none can skip auth.
export const adminRouter = Router();

adminRouter.use(requireAdmin, requireCsrf);
adminRouter.use("/projects", adminProjectsRouter);
