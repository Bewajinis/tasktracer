import { describe, expect, it, vi } from "vitest";
import request from "supertest";

/**
 * End-to-end auth flow test.
 *
 * Only the persistence layer (Mongoose models) and the notification provider
 * are faked — validators, service, controllers, routes, auth middleware,
 * cookie handling, JWT signing/verification and password hashing all run for
 * real, exactly as they do in production.
 */
const { UserModel, SessionModel, captured } = vi.hoisted(() => {
  type Doc = Record<string, unknown>;

  let sequence = 0;
  const nextId = (): string => (++sequence).toString(16).padStart(24, "0");

  function matches(doc: Doc, filter: Doc): boolean {
    for (const [key, condition] of Object.entries(filter)) {
      const value = doc[key];

      // MongoDB treats `null` as "missing or null".
      if (condition === null || condition === undefined) {
        if (value !== null && value !== undefined) return false;
        continue;
      }

      if (condition instanceof Date) {
        if (!(value instanceof Date) || value.getTime() !== condition.getTime()) return false;
        continue;
      }

      if (typeof condition === "object") {
        const expected = condition as Doc;
        if ("$gt" in expected) {
          if (!(value instanceof Date) || !(expected.$gt instanceof Date) || value <= expected.$gt) {
            return false;
          }
          continue;
        }
        if ("$ne" in expected) {
          if (String(value) === String(expected.$ne)) return false;
          continue;
        }
        if ("$exists" in expected) {
          const exists = value !== undefined && value !== null;
          if (exists !== Boolean(expected.$exists)) return false;
          continue;
        }
        if (String(value) !== String(condition)) return false;
        continue;
      }

      if (String(value) !== String(condition)) return false;
    }
    return true;
  }

  function applyUpdate(doc: Doc, update: Doc): void {
    const { $set, $unset, ...rest } = update as { $set?: Doc; $unset?: Doc } & Doc;
    if ($set) Object.assign(doc, $set);
    if ($unset) for (const key of Object.keys($unset)) delete doc[key];
    for (const [key, value] of Object.entries(rest)) {
      if (!key.startsWith("$")) doc[key] = value;
    }
  }

  /** Minimal chainable query: `.select()` and `.lean()` are all the service uses. */
  class FakeQuery {
    private readonly lookup: () => Doc | null;

    constructor(lookup: () => Doc | null) {
      this.lookup = lookup;
    }

    select(): this {
      return this;
    }

    lean(): Promise<Doc | null> {
      return Promise.resolve(this.lookup());
    }

    then(
      onFulfilled?: ((value: Doc | null) => unknown) | null,
      onRejected?: ((reason: unknown) => unknown) | null,
    ): Promise<unknown> {
      return this.lean().then(
        onFulfilled ?? undefined,
        onRejected ?? undefined,
      );
    }
  }

  function createModel() {
    const docs: Doc[] = [];

    const find = (filter: Doc): Doc | null =>
      docs.find((doc) => matches(doc, filter)) ?? null;

    return {
      docs,
      async create(input: Doc): Promise<Doc> {
        const doc: Doc = { ...input };
        if (doc._id === undefined) doc._id = nextId();
        docs.push(doc);
        return doc;
      },
      findOne(filter: Doc): FakeQuery {
        return new FakeQuery(() => find(filter));
      },
      findById(id: unknown): FakeQuery {
        return new FakeQuery(() => find({ _id: id as Doc }));
      },
      async findByIdAndUpdate(id: unknown, update: Doc): Promise<Doc | null> {
        const doc = find({ _id: id as Doc });
        if (doc) applyUpdate(doc, update);
        return doc;
      },
      async findOneAndUpdate(filter: Doc, update: Doc): Promise<Doc | null> {
        const doc = find(filter);
        if (doc) applyUpdate(doc, update);
        return doc;
      },
      async findByIdAndDelete(id: unknown): Promise<Doc | null> {
        const index = docs.findIndex((doc) => matches(doc, { _id: id as Doc }));
        if (index === -1) return null;
        return docs.splice(index, 1)[0] ?? null;
      },
      async updateOne(filter: Doc, update: Doc): Promise<{ matchedCount: number }> {
        const doc = find(filter);
        if (!doc) return { matchedCount: 0 };
        applyUpdate(doc, update);
        return { matchedCount: 1 };
      },
      async updateMany(
        filter: Doc,
        update: Doc,
      ): Promise<{ matchedCount: number }> {
        let matchedCount = 0;
        for (const doc of docs) {
          if (matches(doc, filter)) {
            applyUpdate(doc, update);
            matchedCount += 1;
          }
        }
        return { matchedCount };
      },
      async deleteMany(filter: Doc): Promise<{ deletedCount: number }> {
        let deletedCount = 0;
        for (let i = docs.length - 1; i >= 0; i -= 1) {
          const doc = docs[i];
          if (doc && matches(doc, filter)) {
            docs.splice(i, 1);
            deletedCount += 1;
          }
        }
        return { deletedCount };
      },
    };
  }

  return {
    UserModel: createModel(),
    SessionModel: createModel(),
    captured: {
      verification: [] as string[],
      reset: [] as string[],
      sms: [] as string[],
    },
  };
});

vi.mock("../src/models/user.model.js", () => ({ UserModel }));
vi.mock("../src/models/session.model.js", () => ({ SessionModel }));
vi.mock("../src/providers/mock-notification.provider.js", () => ({
  MockNotificationProvider: class {
    async sendVerificationEmail(_email: string, token: string): Promise<void> {
      captured.verification.push(token);
    }

    async sendPasswordResetEmail(_email: string, token: string): Promise<void> {
      captured.reset.push(token);
    }

    async sendVerificationSms(_phone: string, token: string): Promise<void> {
      captured.sms.push(token);
    }
  },
}));

import { createApp } from "../src/app.js";

function setCookiePairs(res: { headers: Record<string, unknown> }): Record<string, string> {
  const raw = res.headers["set-cookie"];
  const entries = Array.isArray(raw) ? raw : raw ? [String(raw)] : [];
  const pairs: Record<string, string> = {};
  for (const entry of entries) {
    const pair = String(entry).split(";")[0] ?? "";
    const separator = pair.indexOf("=");
    if (separator > 0) {
      pairs[pair.slice(0, separator)] = pair.slice(separator + 1);
    }
  }
  return pairs;
}

function asCookieHeader(pairs: Record<string, string>): string {
  return Object.entries(pairs)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

async function register(client: ReturnType<typeof createApp>, email: string, password: string) {
  const res = await request(client).post("/api/auth/register").send({
    name: `User ${email}`,
    email,
    password,
    phone: "+44 20 7946 0958",
  });
  expect(res.status).toBe(201);
  const token = captured.verification[captured.verification.length - 1];
  const verified = await request(client)
    .post("/api/auth/verify-email")
    .send({ token });
  expect(verified.status).toBe(200);
}

async function login(client: ReturnType<typeof createApp>, email: string, password: string) {
  const res = await request(client).post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return setCookiePairs(res);
}

describe("auth flow (real service, faked persistence)", () => {
  it("registers, verifies, logs in, refreshes and detects refresh-token reuse", async () => {
    const client = createApp();

    // Registration creates an unverified account and captures the token.
    const registered = await request(client).post("/api/auth/register").send({
      name: "Ada Lovelace",
      email: "Ada@Example.com",
      password: "engine123",
      phone: "+44 20 7946 0958",
    });
    expect(registered.status).toBe(201);
    expect(registered.body.data.user).toMatchObject({
      email: "ada@example.com",
      emailVerified: false,
      accountStatus: "active",
    });
    expect(registered.body.data.user).not.toHaveProperty("passwordHash");
    expect(captured.verification).toHaveLength(1);

    // Duplicate registration is rejected.
    const duplicate = await request(client).post("/api/auth/register").send({
      name: "Ada Again",
      email: "ada@example.com",
      password: "engine123",
      phone: "+44 20 7946 0958",
    });
    expect(duplicate.status).toBe(409);

    // Login is refused until the address is verified.
    const blocked = await request(client)
      .post("/api/auth/login")
      .send({ email: "ada@example.com", password: "engine123" });
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toContain("Email not verified");

    // Verify with the token from the (mock) verification email.
    const verified = await request(client)
      .post("/api/auth/verify-email")
      .send({ token: captured.verification[0] });
    expect(verified.status).toBe(200);

    // Re-using the consumed verification token fails.
    const replayedVerification = await request(client)
      .post("/api/auth/verify-email")
      .send({ token: captured.verification[0] });
    expect(replayedVerification.status).toBe(401);

    // Login issues both HttpOnly cookies.
    const auth = await login(client, "ada@example.com", "engine123");
    expect(auth.tt_access).toBeTruthy();
    expect(auth.tt_refresh).toBeTruthy();

    // The access cookie unlocks the profile endpoint.
    const me = await request(client)
      .get("/api/auth/me")
      .set("Cookie", asCookieHeader(auth));
    expect(me.status).toBe(200);
    expect(me.body.data.user).toMatchObject({
      name: "Ada Lovelace",
      email: "ada@example.com",
      emailVerified: true,
    });
    expect(me.body.data.user).not.toHaveProperty("passwordHash");

    // Refresh rotates both cookies onto a new session row.
    const refreshed = await request(client)
      .post("/api/auth/refresh")
      .set("Cookie", `tt_refresh=${auth.tt_refresh}`);
    expect(refreshed.status).toBe(200);
    const rotated = setCookiePairs(refreshed);
    expect(rotated.tt_refresh).toBeTruthy();
    expect(rotated.tt_refresh).not.toBe(auth.tt_refresh);

    const meAfterRefresh = await request(client)
      .get("/api/auth/me")
      .set("Cookie", asCookieHeader(rotated));
    expect(meAfterRefresh.status).toBe(200);

    // Replaying the consumed refresh token is reuse → whole family revoked.
    const replay = await request(client)
      .post("/api/auth/refresh")
      .set("Cookie", `tt_refresh=${auth.tt_refresh}`);
    expect(replay.status).toBe(403);
    expect(replay.body.message).toContain("reuse");

    // The rotated token is dead as well, because the family was revoked.
    const afterReuse = await request(client)
      .post("/api/auth/refresh")
      .set("Cookie", `tt_refresh=${rotated.tt_refresh}`);
    expect(afterReuse.status).toBe(403);

    // Logout clears both cookies.
    const loggedOut = await request(client)
      .post("/api/auth/logout")
      .set("Cookie", `tt_refresh=${auth.tt_refresh}`);
    expect(loggedOut.status).toBe(200);
    const cleared = setCookiePairs(loggedOut);
    expect(cleared.tt_access).toBe("");
    expect(cleared.tt_refresh).toBe("");

    // Without cookies the API reports the session as missing.
    const anonymous = await request(client).get("/api/auth/me");
    expect(anonymous.status).toBe(401);
  });

  it("resets a password, revokes sessions and blocks the old password", async () => {
    const client = createApp();
    const email = "bob@example.com";

    await register(client, email, "firstPass1");
    const beforeReset = await login(client, email, "firstPass1");

    // Request a reset link (token captured by the mock provider).
    const requested = await request(client)
      .post("/api/auth/password/reset-request")
      .send({ email });
    expect(requested.status).toBe(200);
    expect(captured.reset).toHaveLength(1);

    const reset = await request(client)
      .post("/api/auth/password/reset")
      .send({ token: captured.reset[0], newPassword: "secondPass2" });
    expect(reset.status).toBe(200);

    // Sessions issued before the reset can no longer refresh.
    const staleRefresh = await request(client)
      .post("/api/auth/refresh")
      .set("Cookie", `tt_refresh=${beforeReset.tt_refresh}`);
    expect(staleRefresh.status).toBe(403);

    // Old password is rejected, new password works.
    const oldPassword = await request(client)
      .post("/api/auth/login")
      .send({ email, password: "firstPass1" });
    expect(oldPassword.status).toBe(401);

    const newPassword = await request(client)
      .post("/api/auth/login")
      .send({ email, password: "secondPass2" });
    expect(newPassword.status).toBe(200);

    // An invalid reset token is rejected.
    const badReset = await request(client)
      .post("/api/auth/password/reset")
      .send({ token: "not-a-real-token", newPassword: "thirdPass3" });
    expect(badReset.status).toBe(401);
  });

  it("deactivates an account: profile access and login are refused", async () => {
    const client = createApp();
    const email = "carol@example.com";

    await register(client, email, "carolPass1");
    const auth = await login(client, email, "carolPass1");

    const deactivated = await request(client)
      .post("/api/auth/account/deactivate")
      .set("Cookie", asCookieHeader(auth))
      .send({ password: "carolPass1" });
    expect(deactivated.status).toBe(200);

    // Protected routes now answer 403 for this account.
    const me = await request(client)
      .get("/api/auth/me")
      .set("Cookie", asCookieHeader(auth));
    expect(me.status).toBe(403);
    expect(me.body.message).toBe("Account deactivated");

    // And login is refused as well.
    const loginAttempt = await request(client)
      .post("/api/auth/login")
      .send({ email, password: "carolPass1" });
    expect(loginAttempt.status).toBe(403);
    expect(loginAttempt.body.message).toBe("Account deactivated");
  });
});
