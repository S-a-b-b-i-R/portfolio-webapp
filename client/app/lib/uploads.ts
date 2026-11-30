// Direct-to-Cloudinary uploads from the admin. The API signs each upload
// (POST /api/admin/{projects|posts}/:id/uploads); the file goes straight from the
// browser to Cloudinary, never through our server.
import type { Media } from "~/content/types";

import { apiRequest, ApiError } from "./admin-api";

type SignedUpload = {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowed_formats: string;
};

type UploadResult = {
  public_id: string;
  secure_url: string;
  resource_type: "image" | "video" | "raw";
  format: string;
  width?: number;
  height?: number;
};

export const IMAGE_TYPES =
  "image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml";
export const VIDEO_TYPES = "video/mp4,video/quicktime,video/webm";

/** Whose folder an upload goes into. */
export type UploadOwner = { kind: "projects" | "posts"; id: string };

/** Uploads one file into the owner's folder, reporting progress 0-1. */
export async function uploadFile(
  owner: UploadOwner,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<Media> {
  const { upload } = await apiRequest<{ upload: SignedUpload }>(
    `/admin/${owner.kind}/${owner.id}/uploads`,
    { method: "POST" },
  );

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", upload.apiKey);
  form.append("timestamp", String(upload.timestamp));
  form.append("signature", upload.signature);
  form.append("folder", upload.folder);
  form.append("allowed_formats", upload.allowed_formats);

  // XMLHttpRequest, not fetch: fetch can't report upload progress.
  const result = await new Promise<UploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", upload.uploadUrl);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      const body = xhr.response as
        (UploadResult & { error?: { message?: string } }) | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url) {
        resolve(body);
      } else {
        reject(
          new ApiError(
            xhr.status,
            body?.error?.message ?? `Upload failed (${xhr.status})`,
          ),
        );
      }
    };
    xhr.onerror = () =>
      reject(new ApiError(0, "Upload failed. Check your connection."));
    xhr.send(form);
  });

  return toMedia(result);
}

// Delivery URLs. Transformations are chained with "/" rather than commas so
// srcset candidates stay comma-free (the model splits srcset on commas).
const RESPONSIVE_WIDTHS = [480, 960, 1440, 1920];

function withTransform(secureUrl: string, transform: string, ext?: string) {
  const [base, rest] = secureUrl.split("/upload/");
  const path = ext ? rest!.replace(/\.[^./]+$/, `.${ext}`) : rest!;
  return `${base}/upload/${transform}/${path}`;
}

function toMedia(r: UploadResult): Media {
  const width = r.width ?? 0;
  const height = r.height ?? 0;
  const base = { publicId: r.public_id, width, height };

  if (r.resource_type === "video") {
    // Any upload format plays as .mp4; the first frame is the poster.
    return {
      ...base,
      src: withTransform(r.secure_url, "q_auto", "mp4"),
      poster: withTransform(r.secure_url, "so_0/f_auto/q_auto", "jpg"),
    };
  }
  if (r.format === "svg") return { ...base, src: r.secure_url };

  // Modern format and quality per browser; a few widths up to the original.
  const widths = RESPONSIVE_WIDTHS.filter((w) => w < width);
  const candidates = [...widths, width].map(
    (w) => `${withTransform(r.secure_url, `w_${w}/f_auto/q_auto`)} ${w}w`,
  );
  return {
    ...base,
    // Fallback for browsers without srcset; capped so it's never huge.
    src: withTransform(r.secure_url, "c_limit,w_1920/f_auto/q_auto"),
    srcSet: candidates.join(", "),
  };
}
