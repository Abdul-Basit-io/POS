import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    refreshTokenHash: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
    },
    ip: {
      type: String,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 }, // TTL index for automatic purging
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Speeds up the exact query shape used by getUserSessions()
// (find({ user, revokedAt: null })) and by refreshAccessToken/logout's
// implicit "is this session still active for this user" checks.
// The existing single-field `user: 1, index: true` above stays — Mongo
// will pick whichever index best serves a given query; this compound index
// specifically optimizes the common "active sessions for this user" case.
sessionSchema.index({ user: 1, revokedAt: 1 });

const sessionModel = mongoose.model('Session', sessionSchema);

export default sessionModel;