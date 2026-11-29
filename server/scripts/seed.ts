// Imports the local case studies (client/app/content/projects) into MongoDB.
// By default only inserts projects that don't exist yet, so edits made in the
// admin are never overwritten. `npm run seed -- --force` replaces the content
// of existing projects from the local files (keeps their publish state).
import { readFile } from "node:fs/promises";

import { projectMeta } from "../../client/app/content/projects/meta.ts";
import { connectDb, disconnectDb } from "../src/db.ts";
import { Project } from "../src/models/project.ts";

const force = process.argv.includes("--force");

await connectDb();
try {
  await Project.syncIndexes();
  for (const meta of projectMeta) {
    const bodyUrl = new URL(
      `../../client/app/content/projects/${meta.slug}.md`,
      import.meta.url,
    );
    const body = await readFile(bodyUrl, "utf8");
    const existing = await Project.findOne({ slug: meta.slug });

    if (!existing) {
      // Goes through save(), so validators and the publishedAt hook run.
      await Project.create({ ...meta, body, state: "published" });
      console.log(`created ${meta.slug} (published)`);
    } else if (force) {
      existing.set({ ...meta, body });
      await existing.save();
      console.log(`updated ${meta.slug} (${existing.state})`);
    } else {
      console.log(
        `skipped ${meta.slug}: already exists (use --force to replace)`,
      );
    }
  }
} finally {
  await disconnectDb();
}
