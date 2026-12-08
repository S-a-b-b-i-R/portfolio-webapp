import { isIP } from "node:net";

import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const MINUTE = 60_000;

// In-memory stores: the API runs as one instance, and a restart (or Render's
// idle sleep, which outlasts the windows) only resets the counts.
const common = {
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // Only failed attempts count; signing in successfully costs nothing.
  skipSuccessfulRequests: true,
} as const;

const tooMany = (minutes: number) => ({
  error: `Too many failed attempts. Try again in ${minutes} minutes.`,
});

/**
 * The visitor's IP as Vercel reports it. Counting X-Forwarded-For hops doesn't
 * work here: Vercel keeps client-sent entries and the number of entries the
 * Vercel -> Render path adds varies, so a fixed TRUST_PROXY either trusts a
 * spoofed entry or lumps visitors together. Vercel forwards x-real-ip to
 * rewrite destinations instead. Without it (e.g. local dev) this falls back to
 * req.ip; calling the API host directly could fake the header, which the
 * global limiter below still caps.
 */
export function clientIp(req: Request) {
  const real = req.get("x-real-ip")?.trim();
  return real && isIP(real) ? real : (req.ip ?? "unknown");
}

/** Per client IP (IPv6 grouped by /56, as express-rate-limit does). */
export const loginLimiterPerIp = rateLimit({
  ...common,
  keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
  windowMs: 15 * MINUTE,
  limit: 5,
  message: tooMany(15),
});

/**
 * Contact form, per client IP. Counts every request, not only failures:
 * a flood of valid messages is the thing to stop. Through Vercel all
 * visitors currently share one bucket (no x-real-ip; see clientIp), so this
 * is also roughly a site-wide limit.
 */
export const contactLimiterPerIp = rateLimit({
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
  windowMs: 10 * MINUTE,
  limit: 5,
  message: {
    error: "Too many messages in a short time. Try again in 10 minutes.",
  },
});

/** Contact form across all clients: a ceiling on stored messages per day. */
export const contactLimiterGlobal = rateLimit({
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: () => "all",
  windowMs: 24 * 60 * MINUTE,
  limit: 50,
  message: { error: "The contact form is closed for today. Try tomorrow." },
});

/**
 * Across all clients: caps guessing even if an attacker spreads requests over
 * many IPs or spoofs X-Forwarded-For by calling the API host directly.
 */
export const loginLimiterGlobal = rateLimit({
  ...common,
  windowMs: 60 * MINUTE,
  limit: 30,
  keyGenerator: () => "all",
  message: tooMany(60),
});
