import { createHash } from "node:crypto";

import { config } from "../config.ts";

// Direct-to-Cloudinary signed uploads, without the SDK: the API signs the
// upload parameters, the browser sends the file to Cloudinary itself.
// https://cloudinary.com/documentation/authentication_signatures

const { cloudName, apiKey, apiSecret } = config.cloudinary;

export const cloudinaryConfigured = () =>
  Boolean(cloudName && apiKey && apiSecret);

/** Formats the site can show: images, and videos (delivered as .mp4). */
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif,gif,svg,mp4,mov,webm";

function sign(params: Record<string, string | number>) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1")
    .update(toSign + apiSecret)
    .digest("hex");
}

/** Everything the browser needs for one upload into `folder`. */
export function signUpload(folder: string) {
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    apiKey,
    ...params,
    signature: sign(params),
  };
}

/** "image" or "video", from a delivery URL like …/video/upload/…. */
export function resourceType(src: string) {
  return /\/video\/upload\//.test(src) ? "video" : "image";
}

/**
 * Deletes uploaded assets by public id (Admin API, up to 100 per call).
 * Returns the ids Cloudinary didn't report as deleted.
 */
export async function deleteAssets(
  assets: { publicId: string; type: "image" | "video" }[],
) {
  const failed: string[] = [];
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  for (const type of ["image", "video"] as const) {
    const ids = assets.filter((a) => a.type === type).map((a) => a.publicId);
    for (let i = 0; i < ids.length; i += 100) {
      const batch = ids.slice(i, i + 100);
      const query = batch
        .map((id) => `public_ids[]=${encodeURIComponent(id)}`)
        .join("&");
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/resources/${type}/upload?${query}`,
        {
          method: "DELETE",
          headers: { authorization: `Basic ${auth}` },
          signal: AbortSignal.timeout(15_000),
        },
      );
      const body = (await res.json().catch(() => null)) as {
        deleted?: Record<string, string>;
      } | null;
      for (const id of batch) {
        const state = body?.deleted?.[id];
        if (state !== "deleted" && state !== "not_found") failed.push(id);
      }
    }
  }
  return failed;
}
