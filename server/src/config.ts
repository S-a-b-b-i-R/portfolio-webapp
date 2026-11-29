export const config = {
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGODB_URI ?? "",
};

export function requireMongoUri() {
  if (!config.mongoUri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to server/.env and add your Atlas connection string.",
    );
  }
  return config.mongoUri;
}
