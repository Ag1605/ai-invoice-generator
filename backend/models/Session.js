
import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    refreshTokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false
    },

    familyId: {
      type: String,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    revokedAt: {
      type: Date,
      default: null
    },

    replacedBySessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null
    },

    lastUsedAt: {
      type: Date,
      default: Date.now
    },

    userAgent: {
      type: String,
      default: "",
      maxlength: 500
    },

    ipAddress: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Find sessions by user.
sessionSchema.index({ userId: 1 });

// Find sessions belonging to a token family.
sessionSchema.index({ familyId: 1 });

// Automatically remove expired records.
sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const Session = mongoose.model("Session", sessionSchema);

export default Session;
