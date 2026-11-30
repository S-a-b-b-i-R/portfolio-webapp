import mongoose from "mongoose";

import { requireMongoUri } from "./config.ts";

// Strip `$`-operators from query filters built from request input
// (guards against NoSQL query injection).
mongoose.set("sanitizeFilter", true);
// Fail fast instead of queueing queries for 10 s while disconnected.
mongoose.set("bufferCommands", false);
// With buffering off, Mongoose's automatic index builds run before the
// connection opens and fail silently; ensureIndexes() builds them instead.
mongoose.set("autoIndex", false);

mongoose.connection.on("disconnected", () =>
  console.warn("MongoDB disconnected"),
);
mongoose.connection.on("reconnected", () =>
  console.info("MongoDB reconnected"),
);
mongoose.connection.on("error", (err) => console.error("MongoDB error:", err));

export async function connectDb() {
  await mongoose.connect(requireMongoUri(), {
    serverSelectionTimeoutMS: 10_000,
  });
}

/**
 * Creates any missing index declared by a registered model (unique slugs,
 * list-query indexes, session expiry). Never drops an index.
 */
export async function ensureIndexes() {
  await Promise.all(
    Object.values(mongoose.models).map((m) => m.createIndexes()),
  );
}

export function dbState() {
  return mongoose.connection.readyState === 1 ? "up" : "down";
}

export function disconnectDb() {
  return mongoose.disconnect();
}
