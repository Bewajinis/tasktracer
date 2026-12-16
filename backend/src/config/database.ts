import mongoose from "mongoose";
import { env } from "./env.js";

export type DatabaseStatus = "connected" | "disconnected";

let connectionPromise: Promise<typeof mongoose> | null = null;

// Log only the error message — never the connection string, which may contain credentials.
mongoose.connection.on("error", (err: Error) => {
  console.error("MongoDB connection error:", err.message);
});

/** Establish the Mongoose connection. Safe to call more than once. */
export async function connectDatabase(): Promise<void> {
  if (connectionPromise) {
    await connectionPromise;
    return;
  }

  connectionPromise = mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await connectionPromise;
  } catch (err) {
    connectionPromise = null;
    throw err;
  }
}

/** Close the Mongoose connection safely during shutdown. */
export async function disconnectDatabase(): Promise<void> {
  if (!connectionPromise) {
    return;
  }
  connectionPromise = null;
  await mongoose.disconnect();
}

/** Minimal connectivity detail for the health endpoint — exposes no credentials. */
export function getDatabaseStatus(): DatabaseStatus {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
