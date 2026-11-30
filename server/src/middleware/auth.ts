import type { CookieOptions, RequestHandler, Response } from "express";

import { config } from "../config.ts";
import { safeEqual } from "../lib/tokens.ts";
import { findSession, type AdminSession } from "../services/auth.ts";

declare module "express-serve-static-core" {
  interface Request {
    adminSession?: AdminSession;
  }
}

// __Host- pins the cookie to this exact host over HTTPS (no Domain, Path=/).
// Browsers reject that prefix without Secure, so plain-http dev drops it.
export const SESSION_COOKIE = config.secureCookies ? "__Host-sid" : "sid";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.secureCookies,
  // Never sent on cross-site requests, including top-level navigations:
  // the admin is only ever reached from this site.
  sameSite: "strict",
  path: "/",
};

export function setSessionCookie(res: Response, token: string, expires: Date) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

export function sessionToken(cookies: unknown) {
  const raw = (cookies as Record<string, unknown> | undefined)?.[
    SESSION_COOKIE
  ];
  // Tokens are 43 base64url chars; reject anything else before hashing.
  return typeof raw === "string" && /^[\w-]{43}$/.test(raw) ? raw : null;
}

/** 401 unless the request carries a live admin session. */
export const requireAdmin: RequestHandler = async (req, res, next) => {
  const token = sessionToken(req.cookies);
  const session = token ? await findSession(token) : null;
  if (!session) {
    if (token) clearSessionCookie(res);
    res.status(401).json({ error: "Not signed in" });
    return;
  }
  req.adminSession = session;
  next();
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Synchronizer token: state-changing admin requests must echo the session's
 * CSRF token in X-CSRF-Token. Cross-site pages can't read it (no CORS).
 * Runs after requireAdmin.
 */
export const requireCsrf: RequestHandler = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const sent = req.get("x-csrf-token");
  const expected = req.adminSession?.csrfToken;
  if (!sent || !expected || !safeEqual(sent, expected)) {
    res.status(403).json({ error: "Invalid CSRF token" });
    return;
  }
  next();
};

/**
 * Rejects state-changing requests that a browser marks as coming from another
 * site (Fetch Metadata), or, from browsers without it, from an origin not in
 * APP_ORIGIN. Covers login, which has no session token yet.
 */
export const sameOriginOnly: RequestHandler = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const site = req.get("sec-fetch-site");
  const origin = req.get("origin");
  const allowed = site
    ? site === "same-origin"
    : !!origin && config.appOrigins.includes(origin);
  if (!allowed) {
    res.status(403).json({ error: "Cross-site request blocked" });
    return;
  }
  next();
};
