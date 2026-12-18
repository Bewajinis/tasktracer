import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Tests never touch a real database; provide a placeholder URI so
    // startup env validation succeeds without local MongoDB.
    env: {
      MONGODB_URI: "mongodb://127.0.0.1:27017/tasktracer-test",
      // Placeholder auth secrets so env validation passes on a fresh clone
      // without a local .env (never real secrets — tests use no real JWTs).
      JWT_ACCESS_SECRET: "test-access-secret-0123456789abcdefghijklmnop",
      JWT_REFRESH_SECRET: "test-refresh-secret-0123456789abcdefghijklmnop",
    },
  },
});
