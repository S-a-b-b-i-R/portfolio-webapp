import { isValidObjectId, mongo, Error as MongooseError } from "mongoose";

import { EDITABLE_FIELDS, Project } from "../models/project.ts";

/** A 400/404/409 with per-field messages the admin form can show. */
export class InputError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const notFound = () => new InputError(404, "Project not found");

// Only allow-listed fields from the request body; unknown keys, _id,
// publishedAt and timestamps are dropped. null means "clear this field" and
// becomes undefined, which Mongoose saves as $unset (no nulls in the data).
function pickEditable(input: unknown) {
  const body = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE_FIELDS) {
    if (key in body) out[key] = body[key] ?? undefined;
  }
  return out;
}

// Mongoose's defaults read "Path `x` is required."; the form wants plain text.
function fieldMessage(
  e: MongooseError.ValidatorError | MongooseError.CastError,
) {
  if (e instanceof MongooseError.CastError) return "Invalid value";
  const p = e.properties as { maxlength?: number; min?: number };
  switch (e.kind) {
    case "required":
      return "Required";
    case "maxlength":
      return `At most ${p.maxlength} characters`;
    case "min":
      return `At least ${p.min}`;
    case "regexp":
      return "Invalid format";
    case "enum":
      return "Invalid value";
    default:
      return e.message; // custom validators carry their own message
  }
}

async function saveOrThrow(doc: InstanceType<typeof Project>) {
  try {
    await doc.save();
  } catch (err) {
    if (err instanceof MongooseError.ValidationError) {
      const fields = Object.fromEntries(
        Object.entries(err.errors).map(([path, e]) => [path, fieldMessage(e)]),
      );
      throw new InputError(400, "Some fields need attention", fields);
    }
    if (err instanceof mongo.MongoServerError && err.code === 11000) {
      throw new InputError(409, "Slug already in use", {
        slug: "Another project already uses this slug",
      });
    }
    throw err;
  }
}

/** Every project, drafts included, newest edit first. */
export function listAllProjects() {
  return Project.find()
    .sort({ updatedAt: -1 })
    .select("slug title state featured order publishedAt updatedAt")
    .lean();
}

export async function getProjectById(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const project = await Project.findById(id).lean();
  if (!project) throw notFound();
  return project;
}

/** New projects start as drafts. */
export async function createProject(input: unknown) {
  const doc = new Project({ ...pickEditable(input), state: "draft" });
  await saveOrThrow(doc);
  return doc.toObject();
}

export async function updateProject(id: string, input: unknown) {
  if (!isValidObjectId(id)) throw notFound();
  const doc = await Project.findById(id);
  if (!doc) throw notFound();
  // Whole-document save (not findByIdAndUpdate) so validators that depend on
  // other fields, like "required when published", see the full document.
  doc.set(pickEditable(input));
  await saveOrThrow(doc);
  return doc.toObject();
}

export async function deleteProject(id: string) {
  if (!isValidObjectId(id)) throw notFound();
  const { deletedCount } = await Project.deleteOne({ _id: id });
  if (!deletedCount) throw notFound();
}
