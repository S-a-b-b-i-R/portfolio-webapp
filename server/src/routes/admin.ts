import { Router } from "express";

import { requireAdmin, requireCsrf } from "../middleware/auth.ts";

// Every admin endpoint goes through this router, so none can skip auth.
// Content management (projects, posts) mounts here from slice 7.
export const adminRouter = Router();

adminRouter.use(requireAdmin, requireCsrf);
