import type { Server } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";

const app = createApp();

let server: Server | undefined;

async function start(): Promise<void> {
  // Fail fast with a clear message when configuration or the database is missing
  try {
    await connectDatabase();
    console.log("Connected to MongoDB.");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Failed to connect to MongoDB:", message);
    process.exit(1);
  }

  server = app.listen(env.PORT, () => {
    console.log(`Task Tracker backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

/** Graceful shutdown: stop accepting connections, close the DB, then exit. Never logs secrets. */
async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received — shutting down gracefully...`);

  const forceExit = setTimeout(() => {
    console.error("Shutdown timed out — forcing exit.");
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  try {
    const currentServer = server;
    if (currentServer) {
      await new Promise<void>((resolve, reject) => {
        currentServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDatabase();
    console.log("Shutdown complete.");
    process.exit(0);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Error during shutdown:", message);
    process.exit(1);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void start();
