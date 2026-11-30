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

// Number of X-Forwarded-For entries (no addresses), logged to measure the
// proxy hops in front of the API for TRUST_PROXY.
const forwardedHops = (req: Request) =>
  req.get("x-forwarded-for")?.split(",").length ?? 0;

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
      console.warn(
        `Admin login failed (x-forwarded-for hops: ${forwardedHops(req)})`,
      );
      res.status(401).json({ error: "Email or password is incorrect" });
      return;
    }

    // Replace any session this browser already had (no session fixation).
    const previous = sessionToken(req.cookies);
    if (previous) await deleteSession(previous);

    const { token, expiresAt, csrfToken } = await createSession(adminId);
    setSessionCookie(res, token, expiresAt);
    console.info(
      `Admin signed in (x-forwarded-for hops: ${forwardedHops(req)})`,
    );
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
