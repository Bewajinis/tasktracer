import type { ZodType } from "zod";
import { AppError } from "../types/errors.js";

/**
 * Validate untrusted input against a Zod schema.
 * Returns the parsed, typed value or throws an AppError (400) carrying
 * issue details for the response envelope's `errors` array.
 */
export function validate<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw AppError.validation(
      result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  return result.data;
}
