import { describe, expect, it } from "vitest";
import { failure, success } from "../src/utils/response.js";

describe("API response envelope", () => {
  it("builds a success response without data", () => {
    expect(success("All good")).toEqual({ status: "success", message: "All good" });
  });

  it("builds a success response with data", () => {
    expect(success("Found", { id: "1" })).toEqual({
      status: "success",
      message: "Found",
      data: { id: "1" },
    });
  });

  it("builds an error response with an errors array", () => {
    expect(failure("Bad input", [{ path: "title", message: "Required" }])).toEqual({
      status: "error",
      message: "Bad input",
      errors: [{ path: "title", message: "Required" }],
    });
  });

  it("builds an error response without errors", () => {
    expect(failure("Nope")).toEqual({ status: "error", message: "Nope" });
  });

  it("uses the field name 'status', never 'success'", () => {
    const okKeys = Object.keys(success("ok"));
    const badKeys = Object.keys(failure("bad"));

    expect(okKeys).toContain("status");
    expect(badKeys).toContain("status");
    expect(okKeys).not.toContain("success");
    expect(badKeys).not.toContain("success");
  });
});
