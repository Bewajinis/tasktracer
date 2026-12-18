import mongoose from "mongoose";

/**
 * Refresh-token session (blueprint §3, §4).
 *
 * The raw refresh token never touches the database — only its hash is stored.
 * All sessions descended from one login share a `sessionFamilyId` so that
 * token reuse (theft detection) can revoke the whole family at once.
 * `usedAt` marks a rotated (already-presented) token; `revokedAt` marks an
 * explicitly ended session.
 */
export interface Session {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  tokenHash: string;
  sessionFamilyId: string;
  expiry: Date;
  usedAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new mongoose.Schema<Session>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true, ref: "User" },
    tokenHash: { type: String, required: true, unique: true },
    sessionFamilyId: { type: String, required: true, index: true },
    expiry: { type: Date, required: true },
    usedAt: { type: Date },
    revokedAt: { type: Date },
  },
  { timestamps: true },
);

// Automatically remove expired sessions (MongoDB TTL, evaluated ~every minute).
sessionSchema.index({ expiry: 1 }, { expireAfterSeconds: 0 });

export const SessionModel = mongoose.model<Session>("Session", sessionSchema);
