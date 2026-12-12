import type { ErrorHandler } from "hono";
import type { AppEnv } from "../types/index";
import { ApiError } from "../utils/errors";
export const errors: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof ApiError)
    return c.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      error.status,
    );
  // Deliberately omit request payloads, headers, provider errors and stack traces.
  return c.json(
    {
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "The service is temporarily unavailable. Please try again.",
      },
    },
    503,
  );
};
