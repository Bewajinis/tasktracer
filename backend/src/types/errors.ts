/**
 * Shared application error type.
 * Thrown by services/validators and converted to the API response envelope
 * by the centralised error handler.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly errors?: readonly unknown[];

  constructor(statusCode: number, message: string, code = "APP_ERROR", errors?: readonly unknown[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }

  static validation(errors: readonly unknown[], message = "Validation failed"): AppError {
    return new AppError(400, message, "VALIDATION_ERROR", errors);
  }

  static badRequest(message = "Bad request", errors?: readonly unknown[]): AppError {
    return new AppError(400, message, "BAD_REQUEST", errors);
  }

  static unauthorized(message = "Authentication required"): AppError {
    return new AppError(401, message, "UNAUTHORIZED");
  }

  static forbidden(message = "Access denied"): AppError {
    return new AppError(403, message, "FORBIDDEN");
  }

  static notFound(message = "Resource not found"): AppError {
    return new AppError(404, message, "NOT_FOUND");
  }

  static conflict(message = "Conflict", errors?: readonly unknown[]): AppError {
    return new AppError(409, message, "CONFLICT", errors);
  }

  static tooManyRequests(message = "Too many requests"): AppError {
    return new AppError(429, message, "RATE_LIMITED");
  }
}
