import { describe, expect, it } from "vitest";
import { z } from "zod";
import { validate } from "../src/utils/validate.js";
import { AppError } from "../src/types/errors.js";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  count: z.number().int().nonnegative(),
});

describe("validate()", () => {
  it("returns the parsed, typed value for valid input", () => {
    const result = validate(schema, { title: "Buy milk", count: 3 });

    expect(result).toEqual({ title: "Buy milk", count: 3 });
  });

  it("throws an AppError (400, VALIDATION_ERROR) with issue details for invalid input", () => {
    let thrown: unknown;
    try {
      validate(schema, { title: "", count: -1 });
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(AppError);
    if (thrown instanceof AppError) {
      expect(thrown.statusCode).toBe(400);
      expect(thrown.code).toBe("VALIDATION_ERROR");
      expect(Array.isArray(thrown.errors)).toBe(true);
      expect(thrown.errors).toHaveLength(2);
    }
  });

  it("throws for non-object input", () => {
    let thrown: unknown;
    try {
      validate(schema, "not an object");
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(AppError);
  });
});

describe("AppError factories", () => {
  it("maps factories to the correct status codes", () => {
    expect(AppError.badRequest().statusCode).toBe(400);
    expect(AppError.validation([]).statusCode).toBe(400);
    expect(AppError.unauthorized().statusCode).toBe(401);
    expect(AppError.forbidden().statusCode).toBe(403);
    expect(AppError.notFound().statusCode).toBe(404);
    expect(AppError.conflict().statusCode).toBe(409);
  });

  it("carries a machine-readable code and optional details", () => {
    const err = AppError.validation([{ path: "email", message: "Invalid" }]);

    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.errors).toEqual([{ path: "email", message: "Invalid" }]);
    expect(err).toBeInstanceOf(Error);
  });
});
