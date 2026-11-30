import { model, Schema } from "mongoose";

// Server-side admin sessions. The cookie holds a random token; only its
// SHA-256 hash is stored, so a database leak doesn't leak live sessions.
const sessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    admin: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
    /** Sent back in the X-CSRF-Token header on state-changing requests. */
    csrfToken: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// MongoDB deletes sessions once they expire.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ admin: 1 });

export const Session = model("Session", sessionSchema);
