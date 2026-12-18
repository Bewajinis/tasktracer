import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { UserModel } from "../src/models/user.model.js";

function baseUser() {
  return {
    name: "Ada Lovelace",
    email: "ada@example.com",
    passwordHash: "argon2id$fake-hash",
  };
}

/** Validate a document and return the keyed validation errors (empty when valid). */
async function validationErrors(doc: mongoose.Document): Promise<Record<string, unknown>> {
  try {
    await doc.validate();
    return {};
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      return err.errors;
    }
    throw err;
  }
}

describe("User model", () => {
  it("accepts a minimal valid user and applies defaults", async () => {
    const user = new UserModel(baseUser());

    await user.validate();
    expect(user.accountStatus).toBe("active");
    expect(user.emailVerified).toBe(false);
    expect(user.phoneVerified).toBe(false);
    expect(user.preferences.timezone).toBe("UTC");
    expect(user.preferences.emailNotifications).toBe(true);
    expect(user.preferences.smsNotifications).toBe(false);
    expect(user.preferences.dailyGoal).toBe(0);
    expect(user.preferences.weeklyGoal).toBe(0);
    expect(user.preferences.workingHours.mon.start).toBe("09:00");
    expect(user.preferences.workingHours.mon.end).toBe("17:00");
    expect(user.preferences.workingHours.sun.start).toBe("09:00");
    expect(user.preferences.workingHours.sun.end).toBe("17:00");
  });

  it("requires name, email and passwordHash", async () => {
    const errors = await validationErrors(new UserModel({}));

    expect(Object.keys(errors)).toEqual(expect.arrayContaining(["name", "email", "passwordHash"]));
  });

  it("normalises email to lowercase and trims it", async () => {
    const user = new UserModel({ ...baseUser(), email: "  Ada@Example.COM  " });

    await user.validate();
    expect(user.email).toBe("ada@example.com");
  });

  it("rejects an unknown accountStatus", async () => {
    const errors = await validationErrors(
      new UserModel({ ...baseUser(), accountStatus: "banned" as "active" }),
    );

    expect(errors).toHaveProperty("accountStatus");
  });

  it("rejects negative goals", async () => {
    const user = new UserModel(baseUser());
    user.preferences.dailyGoal = -1;

    expect(await validationErrors(user)).toHaveProperty("preferences.dailyGoal");
  });

  it("marks secret fields as select:false", () => {
    expect(userSchemaSelect("passwordHash")).toBe(false);
    expect(userSchemaSelect("emailVerificationTokenHash")).toBe(false);
    expect(userSchemaSelect("phoneVerificationTokenHash")).toBe(false);
    expect(userSchemaSelect("passwordResetTokenHash")).toBe(false);
  });

  it("declares a unique index on email", () => {
    const indexes = UserModel.schema.indexes();
    const emailIndex = indexes.find(([keys]) => "email" in keys);

    expect(emailIndex).toBeDefined();
    expect(emailIndex?.[1].unique).toBe(true);
  });

  it("does not mark phone as unique", () => {
    const indexes = UserModel.schema.indexes();
    const phoneIndex = indexes.find(([keys]) => "phone" in keys);

    expect(phoneIndex).toBeUndefined();
  });

  it("keeps pending contact fields optional", async () => {
    const user = new UserModel(baseUser());

    expect(user.pendingEmail).toBeUndefined();
    expect(user.pendingPhone).toBeUndefined();
    await user.validate();
  });

  it("enforces maxlength on email", async () => {
    const errors = await validationErrors(
      new UserModel({ ...baseUser(), email: `${"a".repeat(250)}@x.com` }),
    );

    expect(errors).toHaveProperty("email");
  });
});

function userSchemaSelect(path: string): unknown {
  return UserModel.schema.path(path)?.options.select;
}
