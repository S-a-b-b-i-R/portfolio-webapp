import { rateLimit } from "express-rate-limit";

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

/** Per client IP. Needs TRUST_PROXY set right, or every visitor shares one IP. */
export const loginLimiterPerIp = rateLimit({
  ...common,
  windowMs: 15 * MINUTE,
  limit: 5,
  message: tooMany(15),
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
