function intEnv(name: string, fallback: number, min: number) {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) {
    throw new Error(`${name} must be an integer >= ${min}, got "${raw}"`);
  }
  return n;
}

export const config = {
  port: intEnv("PORT", 4000, 1),
  mongoUri: process.env.MONGODB_URI ?? "",
  // Proxy hops in front of the API (Vercel rewrite + host's proxy), so
  // req.ip and req.protocol reflect the visitor. 0 = no proxy (local dev).
  trustProxy: intEnv("TRUST_PROXY", 0, 0),
};

export function requireMongoUri() {
  if (!config.mongoUri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to server/.env and add your Atlas connection string.",
    );
  }
  return config.mongoUri;
}
