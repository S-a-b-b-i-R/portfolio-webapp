import { projection } from "../models/fields.ts";
import {
  PUBLIC_SETTINGS_FIELDS,
  Settings,
  SETTINGS_ID,
  type PublicSettings,
} from "../models/settings.ts";

/** The public site details, or null before they're set up (npm run seed). */
export function getPublicSettings() {
  return Settings.findById(SETTINGS_ID)
    .select(projection(PUBLIC_SETTINGS_FIELDS))
    .lean<PublicSettings>();
}
