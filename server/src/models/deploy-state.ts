import { model, Schema } from "mongoose";

// One document (_id "site"): whether a rebuild of the prerendered site is
// due, so a pending rebuild survives an API restart (Render redeploys,
// crashes). Admin only; never in a public response.
const deployStateSchema = new Schema(
  {
    _id: { type: String, required: true },
    pending: { type: Boolean, default: false },
    /** When the debounced rebuild fires. */
    dueAt: Date,
    lastTriggeredAt: Date,
    /** Why the last trigger failed; cleared by the next success. */
    lastError: String,
  },
  { timestamps: true },
);

export const DeployState = model("DeployState", deployStateSchema);
