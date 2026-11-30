import type { ErrorRequestHandler } from "express";

import { InputError } from "../services/admin-common.ts";

/** Sends InputErrors as { error, fields } with their status. */
export const onInputError: ErrorRequestHandler = (err, _req, res, next) => {
  if (!(err instanceof InputError)) return next(err);
  res.status(err.status).json({ error: err.message, fields: err.fields });
};
