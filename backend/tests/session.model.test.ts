import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { SessionModel } from "../src/models/session.model.js";

function baseSession() {
  return {
    userId: new mongoose.Types.ObjectId(),
    tokenHash: "sha256$fake-refresh-token-hash",
    sessionFamilyId: "family-01",
    expiry: new Date(Date.now() + 1000 * 60 * 30),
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

describe("Session model", () => {
  it("accepts a minimal valid session", async () => {
    const session = new SessionModel(baseSession());

    await session.validate();
    expect(session.usedAt).toBeUndefined();
    expect(session.revokedAt).toBeUndefined();
  });

  it("requires userId, tokenHash, sessionFamilyId and expiry", async () => {
    const errors = await validationErrors(new SessionModel({}));

    expect(Object.keys(errors)).toEqual(
      expect.arrayContaining(["userId", "tokenHash", "sessionFamilyId", "expiry"]),
    );
  });

  it("declares a unique index on tokenHash", () => {
    const indexes = SessionModel.schema.indexes();
    const tokenIndex = indexes.find(([keys]) => "tokenHash" in keys);

    expect(tokenIndex).toBeDefined();
    expect(tokenIndex?.[1].unique).toBe(true);
  });

  it("declares a TTL index on expiry", () => {
    const indexes = SessionModel.schema.indexes();
    const expiryIndex = indexes.find(([keys]) => "expiry" in keys);

    expect(expiryIndex).toBeDefined();
    expect(expiryIndex?.[1].expireAfterSeconds).toBe(0);
  });

  it("declares indexes on userId and sessionFamilyId", () => {
    const indexes = SessionModel.schema.indexes();
    const paths = indexes.map(([keys]) => Object.keys(keys)[0]);

    expect(paths).toEqual(expect.arrayContaining(["userId", "sessionFamilyId"]));
  });

  it("accepts usedAt and revokedAt after rotation/revocation", async () => {
    const now = new Date();
    const session = new SessionModel({ ...baseSession(), usedAt: now, revokedAt: now });

    await session.validate();
  });

  it("rejects a non-Date expiry", async () => {
    const errors = await validationErrors(
      new SessionModel({ ...baseSession(), expiry: "tomorrow" as unknown as Date }),
    );

    expect(errors).toHaveProperty("expiry");
  });
});
