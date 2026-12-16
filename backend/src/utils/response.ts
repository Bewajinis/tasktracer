/**
 * Shared API response envelope.
 * Shape: { status, message, data } with optional errors: [].
 * The field is always named `status` — never `success`.
 */

export type ApiStatus = "success" | "error";

export interface ApiResponse<T> {
  status: ApiStatus;
  message: string;
  data?: T;
  errors?: readonly unknown[];
}

export function success<T>(message: string, data?: T): ApiResponse<T> {
  if (data === undefined) {
    return { status: "success", message };
  }
  return { status: "success", message, data };
}

export function failure(message: string, errors?: readonly unknown[]): ApiResponse<never> {
  if (errors === undefined) {
    return { status: "error", message };
  }
  return { status: "error", message, errors };
}
