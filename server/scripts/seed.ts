// Imports the local case studies (client/app/content/projects) and the
// initial site settings (client/app/content/settings.ts) into MongoDB.
// By default only inserts what doesn't exist yet, so edits made in the admin
// are never overwritten. `npm run seed -- --force` replaces the content of
// existing projects from the local files (keeps their publish state); it
// never touches existing settings.
import { readFile } from "node:fs/promises";

import { projectMeta } from "../../client/app/content/projects/meta.ts";
import { initialSettings } from "../../client/app/content/settings.ts";
import { connectDb, disconnectDb } from "../src/db.ts";
import { Project } from "../src/models/project.ts";
import { Settings, SETTINGS_ID } from "../src/models/settings.ts";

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

  if (await Settings.exists({ _id: SETTINGS_ID })) {
    console.log("skipped settings: already exist (edit them in the admin)");
  } else {
    await Settings.create({ _id: SETTINGS_ID, ...initialSettings });
    console.log("created settings");
  }
} finally {
  await disconnectDb();
}
