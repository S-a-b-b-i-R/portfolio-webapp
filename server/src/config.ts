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

function deployHookUrl() {
  const raw = process.env.DEPLOY_HOOK_URL?.trim();
  if (!raw) return "";
  // HTTPS only, except a local test hook in development. Never log the URL.
  const ok =
    /^https:\/\//.test(raw) ||
    (!isProduction && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(raw));
  if (!ok) throw new Error("DEPLOY_HOOK_URL must be an https:// URL");
  return raw;
}

export const config = {
  isProduction,
  port: intEnv("PORT", 4000, 1),
  mongoUri: process.env.MONGODB_URI ?? "",
  // Proxy hops Express trusts for req.ip. Keep 0: behind Vercel the hop
  // count varies; rate limits use x-real-ip (middleware/rate-limit.ts).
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
  // Vercel deploy hook: publishing rebuilds the prerendered site. Unset = no
  // automatic rebuilds. Anyone with the URL can trigger builds; keep it secret.
  deployHookUrl: deployHookUrl(),
  deployDebounceSeconds: intEnv("DEPLOY_DEBOUNCE_SECONDS", 60, 0),
  // Image and video uploads (signed; the secret never leaves the server).
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() ?? "",
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() ?? "",
  },
};

export function requireMongoUri() {
  if (!config.mongoUri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to server/.env and add your Atlas connection string.",
    );
  }
  return config.mongoUri;
}
