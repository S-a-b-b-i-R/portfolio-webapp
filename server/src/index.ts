import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { connectDb, disconnectDb, ensureIndexes } from "./db.ts";
import { resumePendingDeploy } from "./services/deploy.ts";

await connectDb();
// Models are registered by now (createApp's imports load them).
await ensureIndexes().catch((err) =>
  console.error("Could not create database indexes:", err),
);
// A rebuild that was due when the API last stopped still happens.
await resumePendingDeploy().catch((err) =>
  console.warn("Could not resume a pending site rebuild:", err),
);

const server = createApp().listen(config.port, (err) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${config.port}`);
});

let shuttingDown = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    setTimeout(() => server.closeAllConnections(), 10_000).unref();
    server.close(() => {
      disconnectDb().then(
        () => process.exit(0),
        () => process.exit(1),
      );
    });
  });
}
