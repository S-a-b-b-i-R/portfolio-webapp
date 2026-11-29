// Imports the local case studies (client/app/content/projects) into MongoDB.
// Safe to re-run: upserts by slug and keeps the original publish date.
import { readFile } from "node:fs/promises";

import { projectMeta } from "../../client/app/content/projects/meta.ts";
import { connectDb, disconnectDb } from "../src/db.ts";
import { Project } from "../src/models/project.ts";

await connectDb();
try {
  await Project.syncIndexes();
  for (const meta of projectMeta) {
    const bodyUrl = new URL(
      `../../client/app/content/projects/${meta.slug}.md`,
      import.meta.url,
    );
    const body = await readFile(bodyUrl, "utf8");
    const doc = await Project.findOneAndUpdate(
      { slug: meta.slug },
      {
        $set: { ...meta, body, state: "published" },
        $setOnInsert: { publishedAt: new Date() },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    console.log(`seeded ${doc.slug} (${doc.state})`);
  }
} finally {
  await disconnectDb();
}
