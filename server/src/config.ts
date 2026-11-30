function intEnv(name: string, fallback: number, min: number) {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) {
    throw new Error(`${name} must be an integer >= ${min}, got "${raw}"`);
  }
  return n;
}

const isProduction = process.env.NODE_ENV === "production";

export const config = {
  isProduction,
  port: intEnv("PORT", 4000, 1),
  mongoUri: process.env.MONGODB_URI ?? "",
  // Proxy hops in front of the API (Vercel rewrite + host's proxy), so
  // req.ip and req.protocol reflect the visitor. 0 = no proxy (local dev).
  trustProxy: intEnv("TRUST_PROXY", 0, 0),
  // Origins allowed to send state-changing requests, for browsers that don't
  // send Sec-Fetch-Site. Same-origin requests are always allowed.
  appOrigins: (
    process.env.APP_ORIGIN ?? (isProduction ? "" : "http://localhost:5173")
  )
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  // Secure cookies need HTTPS; local dev runs on plain http.
  secureCookies: isProduction,
  sessionTtlHours: intEnv("SESSION_TTL_HOURS", 24 * 7, 1),
};

export function requireMongoUri() {
  if (!config.mongoUri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to server/.env and add your Atlas connection string.",
    );
  }
  return config.mongoUri;
}
