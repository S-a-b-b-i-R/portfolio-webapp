import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { connectDb, disconnectDb } from "./db.ts";

await connectDb();

const server = createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => void disconnectDb().then(() => process.exit(0)));
  });
}
