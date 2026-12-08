import { Router } from "express";

import {
  contactLimiterGlobal,
  contactLimiterPerIp,
} from "../middleware/rate-limit.ts";
import { submitMessage } from "../services/contact.ts";
import { onInputError } from "./input-error.ts";

// Public. sameOriginOnly (app.ts) already rejects cross-site posts.
export const contactRouter = Router();

contactRouter.post(
  "/",
  // Per IP first, so requests it rejects don't use up the daily total.
  contactLimiterPerIp,
  contactLimiterGlobal,
  async (req, res) => {
    await submitMessage(req.body);
    // Nothing about the stored message or the email goes back.
    res.status(201).json({ ok: true });
  },
);

contactRouter.use(onInputError);
