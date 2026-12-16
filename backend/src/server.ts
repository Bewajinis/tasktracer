import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Task Tracker backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

/** Graceful shutdown: stop accepting connections, then exit. Never logs secrets. */
function shutdown(signal: string): void {
  console.log(`${signal} received — shutting down gracefully...`);

  server.close((err) => {
    if (err) {
      console.error("Error during shutdown:", err.message);
      process.exit(1);
    }
    console.log("Server closed.");
    process.exit(0);
  });

  // Force exit if open connections hang
  setTimeout(() => {
    console.error("Shutdown timed out — forcing exit.");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
