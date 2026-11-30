import { Router, type Request } from "express";

import { getDummyHash } from "../lib/password.ts";
import {
  clearSessionCookie,
  requireAdmin,
  requireCsrf,
  sessionToken,
  setSessionCookie,
} from "../middleware/auth.ts";
import {
  loginLimiterGlobal,
  loginLimiterPerIp,
} from "../middleware/rate-limit.ts";
import {
  checkCredentials,
  createSession,
  deleteSession,
  type AdminSession,
} from "../services/auth.ts";

export const authRouter = Router();

// Compute the unknown-email comparison hash up front, so the first such
// login isn't slower than a wrong password (which would reveal the email).
void getDummyHash();

const sessionBody = (s: Pick<AdminSession, "email" | "csrfToken">) => ({
  admin: { email: s.email },
  csrfToken: s.csrfToken,
});

// Whether the rate limiter got the visitor's IP from Vercel (no address is
// logged). "no" in production means every visitor shares one limit.
const viaVercel = (req: Request) => (req.get("x-real-ip") ? "yes" : "no");

authRouter.post(
  "/login",
  loginLimiterGlobal,
  loginLimiterPerIp,
  async (req, res) => {
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      password.length > 1024
    ) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const adminId = await checkCredentials(email, password);
    if (!adminId) {
      console.warn(`Admin login failed (x-real-ip: ${viaVercel(req)})`);
      res.status(401).json({ error: "Email or password is incorrect" });
      return;
    }

    // Replace any session this browser already had (no session fixation).
    const previous = sessionToken(req.cookies);
    if (previous) await deleteSession(previous);

    const { token, expiresAt, csrfToken } = await createSession(adminId);
    setSessionCookie(res, token, expiresAt);
    console.info(`Admin signed in (x-real-ip: ${viaVercel(req)})`);
    res.json(sessionBody({ email: email.trim().toLowerCase(), csrfToken }));
  },
);

authRouter.get("/session", requireAdmin, (req, res) => {
  res.json(sessionBody(req.adminSession!));
});

authRouter.post("/logout", requireAdmin, requireCsrf, async (req, res) => {
  await deleteSession(sessionToken(req.cookies)!);
  clearSessionCookie(res);
  res.status(204).end();
});
