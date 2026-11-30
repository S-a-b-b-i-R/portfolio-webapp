// Creates the admin account, or resets its email and password.
//   npm run set-admin -- you@example.com
// Prompts for the password (hidden). Signs out every existing session.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { trusted } from "mongoose";

import { connectDb, disconnectDb } from "../src/db.ts";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/password.ts";
import { Admin } from "../src/models/admin.ts";
import { Session } from "../src/models/session.ts";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+$/.test(email)) {
  console.error("Usage: npm run set-admin -- you@example.com");
  process.exit(1);
}

if (!process.stdin.isTTY) {
  console.error("Run this in an interactive terminal (password is prompted).");
  process.exit(1);
}

// Echo the prompt but not what's typed.
let muted = false;
const output = new Writable({
  write(chunk, _enc, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

async function askHidden(prompt: string) {
  process.stdout.write(prompt);
  muted = true;
  const answer = await rl.question("");
  muted = false;
  process.stdout.write("\n");
  return answer;
}

const password = await askHidden("New admin password: ");
const again = await askHidden("Repeat it: ");
rl.close();

if (password !== again) {
  console.error("Passwords don't match.");
  process.exit(1);
}
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(1);
}

const passwordHash = await hashPassword(password);

await connectDb();
try {
  await Promise.all([Admin.syncIndexes(), Session.syncIndexes()]);
  // Single-user admin: keep exactly one account.
  const existing = await Admin.findOne();
  if (existing) {
    existing.set({ email, passwordHash });
    await existing.save();
    await Admin.deleteMany({ _id: trusted({ $ne: existing._id }) });
  } else {
    await Admin.create({ email, passwordHash });
  }
  const { deletedCount } = await Session.deleteMany({});
  console.log(
    `${existing ? "Updated" : "Created"} admin ${email}; signed out ${deletedCount} session(s).`,
  );
} finally {
  await disconnectDb();
}
