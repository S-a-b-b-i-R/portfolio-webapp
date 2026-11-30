import { trusted, type Types } from "mongoose";

import { config } from "../config.ts";
import { getDummyHash, verifyPassword } from "../lib/password.ts";
import { newToken, sha256 } from "../lib/tokens.ts";
import { Admin } from "../models/admin.ts";
import { Session } from "../models/session.ts";

export type AdminSession = {
  id: Types.ObjectId;
  adminId: Types.ObjectId;
  email: string;
  csrfToken: string;
  expiresAt: Date;
};

/** The admin's id if the credentials match, otherwise null. */
export async function checkCredentials(email: string, password: string) {
  const admin = await Admin.findOne({ email: email.trim().toLowerCase() })
    .select("+passwordHash")
    .lean();
  // Hash even when the email is unknown so timing doesn't reveal it.
  const ok = await verifyPassword(
    password,
    admin?.passwordHash ?? (await getDummyHash()),
  );
  return admin && ok ? admin._id : null;
}

/** Creates a session and returns the raw token for the cookie. */
export async function createSession(adminId: Types.ObjectId) {
  const token = newToken();
  const csrfToken = newToken();
  const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3_600_000);
  await Session.create({
    tokenHash: sha256(token),
    admin: adminId,
    csrfToken,
    expiresAt,
  });
  return { token, expiresAt, csrfToken };
}

export async function findSession(token: string): Promise<AdminSession | null> {
  const session = await Session.findOne({
    tokenHash: sha256(token),
    // The TTL monitor runs about once a minute; don't rely on it to the
    // second. trusted(): sanitizeFilter would otherwise neutralize $gt.
    expiresAt: trusted({ $gt: new Date() }),
  })
    .populate<{ admin: { _id: Types.ObjectId; email: string } | null }>(
      "admin",
      "email",
    )
    .lean();
  if (!session?.admin) return null;
  return {
    id: session._id,
    adminId: session.admin._id,
    email: session.admin.email,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  };
}

export async function deleteSession(token: string) {
  await Session.deleteOne({ tokenHash: sha256(token) });
}
