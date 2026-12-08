// Form building blocks for the admin. Field ids derive from the API's error
// paths ("metrics.0.source" -> "f-metrics-0-source") so the error summary can
// link to the field it's about.
import { useId, useState } from "react";

import type { Media } from "~/content/types";

export const fieldId = (path: string) => `f-${path.replace(/\./g, "-")}`;

const control =
  "mt-1.5 block w-full rounded-md border border-muted bg-paper px-3 aria-invalid:border-accent";

type FieldProps = {
  path: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: "text" | "url" | "number" | "email";
  rows?: number;
  mono?: boolean;
  required?: boolean;
};

export function Field({
  path,
  label,
  value,
  onChange,
  error,
  hint,
  type = "text",
  rows,
  mono,
  required,
}: FieldProps) {
  const id = fieldId(path);
  const hintId = useId();
  const errorId = useId();
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    required,
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {required && <span className="text-muted"> (required)</span>}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {rows ? (
        <textarea
          {...common}
          rows={rows}
          className={`${control} py-2 ${mono ? "font-mono text-sm" : ""}`}
        />
      ) : (
        <input {...common} type={type} className={`${control} min-h-11`} />
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-rule pt-8">
      <legend className="float-left font-display text-3xl">{title}</legend>
      <div className="clear-left space-y-5 pt-2">
        {description && <p className="text-sm text-muted">{description}</p>}
        {children}
      </div>
    </fieldset>
  );
}

export const textButton =
  "inline-flex min-h-11 items-center text-sm text-accent underline-offset-4 hover:underline";

/** Editable list of records, e.g. links or metrics. */
export function Rows<T extends Record<string, string>>({
  path,
  rows,
  onChange,
  columns,
  blank,
  itemLabel,
  errors,
  extra,
}: {
  path: string;
  rows: T[];
  onChange: (rows: T[]) => void;
  columns: {
    key: keyof T & string;
    label: string;
    hint?: string;
    rows?: number;
    type?: FieldProps["type"];
  }[];
  blank: T;
  itemLabel: string;
  errors: Record<string, string>;
  /** Extra controls per row, e.g. an upload button; patch merges into it. */
  extra?: (row: T, patch: (values: Partial<T>) => void) => React.ReactNode;
}) {
  const patchRow = (i: number, values: Partial<T>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...values } : r)));
  const update = (i: number, key: keyof T, value: string) =>
    patchRow(i, { [key]: value } as Partial<T>);

  return (
    <div className="space-y-6">
      {rows.map((row, i) => (
        <div key={i} className="rounded-md border border-rule p-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium">
              {itemLabel} {i + 1}
            </p>
            <button
              type="button"
              className={textButton}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
            >
              Remove
              <span className="sr-only">
                {" "}
                {itemLabel.toLowerCase()} {i + 1}
              </span>
            </button>
          </div>
          {extra && (
            <div className="mt-3">{extra(row, (v) => patchRow(i, v))}</div>
          )}
          <div className="mt-2 grid items-end gap-4 sm:grid-cols-2">
            {columns.map((c) => (
              <div key={c.key} className={c.rows ? "sm:col-span-2" : undefined}>
                <Field
                  path={`${path}.${i}.${c.key}`}
                  label={c.label}
                  hint={c.hint}
                  rows={c.rows}
                  type={c.type}
                  value={row[c.key] ?? ""}
                  onChange={(v) => update(i, c.key, v)}
                  error={errors[`${path}.${i}.${c.key}`]}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        className={textButton}
        onClick={() => onChange([...rows, { ...blank }])}
      >
        Add {itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

/** File picker that uploads to Cloudinary and reports the stored media. */
export function UploadButton({
  label,
  accept,
  upload,
  onUploaded,
}: {
  label: string;
  accept: string;
  upload: (file: File, onProgress: (f: number) => void) => Promise<Media>;
  onUploaded: (media: Media) => void;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const uploading = progress !== null;

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again still triggers
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      onUploaded(await upload(file, setProgress));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-ink px-4 text-sm font-medium transition-colors focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent hover:bg-ink hover:text-paper has-disabled:cursor-wait has-disabled:opacity-70">
        <input
          type="file"
          accept={accept}
          onChange={onChange}
          disabled={uploading}
          className="sr-only"
        />
        {uploading ? `Uploading… ${Math.round(progress * 100)}%` : label}
      </label>
      <p aria-live="polite" className="sr-only">
        {uploading ? "Uploading" : ""}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

/** Small preview of an image (or a video's poster). */
export function MediaPreview({
  src,
  poster,
}: {
  src: string;
  poster?: string;
}) {
  const shown = src.endsWith(".mp4") ? poster : src;
  if (!shown) return null;
  return (
    <img
      src={shown}
      alt=""
      className="max-h-40 w-auto rounded-md border border-rule bg-rule/40"
    />
  );
}
