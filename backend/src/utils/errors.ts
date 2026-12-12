export class ApiError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 501 | 503,
    readonly code: string,
    message: string,
    readonly details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}
export function databaseError(error: { code?: string } | null) {
  if (!error) return;
  if (error.code === "23505")
    throw new ApiError(
      409,
      "CONFLICT",
      "This record or request key already exists.",
    );
  if (["23514", "23503", "22023", "22P02", "P0001"].includes(error.code ?? ""))
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "The record could not be saved. Check the supplied details.",
    );
  if (error.code === "42501")
    throw new ApiError(403, "FORBIDDEN", "This operation is not permitted.");
  throw new ApiError(
    503,
    "SERVICE_UNAVAILABLE",
    "The data service is temporarily unavailable.",
  );
}
