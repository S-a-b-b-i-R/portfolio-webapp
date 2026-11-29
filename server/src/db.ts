import mongoose from "mongoose";

import { requireMongoUri } from "./config.ts";

// Strip `$`-operators from query filters built from request input
// (guards against NoSQL query injection).
mongoose.set("sanitizeFilter", true);

export async function connectDb() {
  await mongoose.connect(requireMongoUri(), {
    serverSelectionTimeoutMS: 10_000,
  });
}

export function dbState() {
  return mongoose.connection.readyState === 1 ? "up" : "down";
}

export function disconnectDb() {
  return mongoose.disconnect();
}
