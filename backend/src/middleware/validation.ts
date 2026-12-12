import type { Context } from "hono";
import type { z } from "zod";
import { ApiError } from "../utils/errors";
export function validate<T extends z.ZodType>(
  schema: T,
  input: unknown,
): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Check the supplied fields.",
      result.error.issues.map((v) => ({
        path: v.path.join("."),
        message:
          v.code === "unrecognized_keys"
            ? "Unexpected fields are not allowed."
            : v.message,
      })),
    );
  return result.data;
}
export async function jsonBody(c: Context, maxBytes: number): Promise<unknown> {
  if (!/^application\/json(?:;|$)/i.test(c.req.header("Content-Type") ?? ""))
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Send application/json.");
  const length = Number(c.req.header("Content-Length"));
  if (length > maxBytes)
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  const reader = c.req.raw.body?.getReader();
  if (!reader) throw new ApiError(400, "INVALID_JSON", "Send a JSON body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.length;
    if (size > maxBytes) {
      await reader.cancel();
      throw new ApiError(
        413,
        "PAYLOAD_TOO_LARGE",
        "Request body is too large.",
      );
    }
    chunks.push(chunk.value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Send valid JSON.");
  }
}
