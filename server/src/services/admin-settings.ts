import {
  Settings,
  SETTINGS_EDITABLE_FIELDS,
  SETTINGS_ID,
} from "../models/settings.ts";
import { pickFields, rebuildSite, saveOrThrow } from "./admin-common.ts";

/** The settings document, or null if it doesn't exist yet. */
export function getSettings() {
  return Settings.findById(SETTINGS_ID).lean();
}

/**
 * Creates or updates the settings. Every field is public, so any change
 * rebuilds the site; saving without changes doesn't.
 */
export async function updateSettings(input: unknown) {
  const doc =
    (await Settings.findById(SETTINGS_ID)) ??
    new Settings({ _id: SETTINGS_ID });
  doc.set(pickFields(input, SETTINGS_EDITABLE_FIELDS));
  const changed = doc.isNew || doc.isModified();
  await saveOrThrow(doc);
  const rebuildAt = changed ? await rebuildSite() : null;
  return { settings: doc.toObject(), rebuildAt, changed };
}
