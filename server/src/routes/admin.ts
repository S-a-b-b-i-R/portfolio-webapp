import { Router } from "express";

import { requireAdmin, requireCsrf } from "../middleware/auth.ts";
import { adminDeployRouter } from "./admin-deploy.ts";
import { adminMessagesRouter } from "./admin-messages.ts";
import { adminPostsRouter } from "./admin-posts.ts";
import { adminProjectsRouter } from "./admin-projects.ts";
import { adminSettingsRouter } from "./admin-settings.ts";

// Every admin endpoint goes through this router, so none can skip auth.
export const adminRouter = Router();

adminRouter.use(requireAdmin, requireCsrf);
adminRouter.use("/projects", adminProjectsRouter);
adminRouter.use("/posts", adminPostsRouter);
adminRouter.use("/settings", adminSettingsRouter);
adminRouter.use("/messages", adminMessagesRouter);
adminRouter.use("/deploy", adminDeployRouter);
