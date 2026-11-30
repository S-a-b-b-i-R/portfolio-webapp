import { model, Schema } from "mongoose";

// The single admin account. Created or reset with `npm run set-admin`.
// Never selected into a public response.
const adminSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    /** scrypt hash, see lib/password.ts. Never the password itself. */
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

export const Admin = model("Admin", adminSchema);
