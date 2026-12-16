import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Tests never touch a real database; provide a placeholder URI so
    // startup env validation succeeds without local MongoDB.
    env: {
      MONGODB_URI: "mongodb://127.0.0.1:27017/tasktracer-test",
    },
  },
});
