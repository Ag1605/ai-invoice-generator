
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import Session from "../models/Session.js";
import { env } from "../config/env.js";

// Access token lifetime.
const ACCESS_TOKEN_LIFETIME = "15m";

// Refresh token lifetime.
export const REFRESH_TOKEN_DAYS_LIMIT = 7;

const REFRESH_TOKEN_LIFETIME =
  REFRESH_TOKEN_DAYS_LIMIT * 24 * 60 * 60 * 1000;

// Concurrent refresh grace period.
const REUSE_GRACE_PERIOD = 10 * 1000;

const JWT_ISSUER = "ai-invoice-generator";
const JWT_AUDIENCE = "ai-invoice-generator-api";

// Hash refresh tokens before storing them.
export const getRefreshTokenHash = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

// Generate a secure random refresh token.
const generateRefreshToken = () => {
  return crypto.randomBytes(48).toString("hex");
};

// Calculate refresh-token expiry.
const getRefreshTokenExpiry = () => {
  return new Date(Date.now() + REFRESH_TOKEN_LIFETIME);
};

// Generate access JWT.
const generateAccessToken = (userId, sessionId) => {
  return jwt.sign(
    {
      sid: sessionId.toString()
    },
    env.jwtAccessSecret,
    {
      subject: userId.toString(),
      expiresIn: ACCESS_TOKEN_LIFETIME,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithm: "HS256"
    }
  );
};

// Create a session during login or registration.
export const createSession = async (user, requestInfo = {}) => {
  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: getRefreshTokenHash(refreshToken),
    familyId: crypto.randomUUID(),
    expiresAt: getRefreshTokenExpiry(),
    userAgent: (requestInfo.userAgent || "").slice(0, 500),
    ipAddress: (requestInfo.ipAddress || "").slice(0, 100)
  });

  const accessToken = generateAccessToken(
    user._id,
    session._id
  );

  return {
    accessToken,
    refreshToken,
    expiresAt: session.expiresAt
  };
};

// Verify access JWT.
export const verifyAccessToken = (token) => {
  return jwt.verify(
    token,
    env.jwtAccessSecret,
    {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ["HS256"]
    }
  );
};

// Create a standard refresh conflict error.
const createRefreshConflict = () => {
  const error = new Error(
    "Refresh request is already being processed. Please retry."
  );

  error.status = 409;
  error.code = "REFRESH_CONFLICT";

  return error;
};

// Rotate a refresh token using a MongoDB transaction.
export const rotateRefreshToken = async (
  rawRefreshToken,
  requestInfo = {}
) => {
  // Validate refresh token format.
  if (
    typeof rawRefreshToken !== "string" ||
    !/^[a-f0-9]{96}$/i.test(rawRefreshToken)
  ) {
    return null;
  }

  const tokenHash = getRefreshTokenHash(rawRefreshToken);

  // Generate replacement token outside the transaction callback.
  // This keeps the same token available if MongoDB retries
  // the transaction callback.
  const newRefreshToken = generateRefreshToken();
  const newRefreshTokenHash = getRefreshTokenHash(newRefreshToken);

  const now = new Date();

  const dbSession = await mongoose.startSession();

  let rotationResult = null;
  let conflictDetected = false;

  try {
    await dbSession.withTransaction(
      async () => {
        rotationResult = null;
        conflictDetected = false;

        const existingSession = await Session.findOne({
          refreshTokenHash: tokenHash
        })
          .select("+refreshTokenHash")
          .session(dbSession);

        // Token does not exist.
        if (!existingSession) {
          return;
        }

        // Token was already revoked.
        if (existingSession.revokedAt) {
          if (!existingSession.replacedBySessionId) {
            return;
          }

          const timeSinceRotation =
            now.getTime() -
            existingSession.revokedAt.getTime();

          // A recently rotated token may be from a
          // simultaneous legitimate refresh request.
          if (timeSinceRotation < REUSE_GRACE_PERIOD) {
            conflictDetected = true;
            return;
          }

          // Old token reused after the grace period.
          // Revoke the active sessions in its family.
          await Session.updateMany(
            {
              familyId: existingSession.familyId,
              revokedAt: null,
              expiresAt: { $gt: now }
            },
            {
              $set: {
                revokedAt: now
              }
            },
            {
              session: dbSession
            }
          );

          return;
        }

        // Reject expired refresh tokens.
        if (existingSession.expiresAt <= now) {
          await Session.updateOne(
            {
              _id: existingSession._id,
              revokedAt: null
            },
            {
              $set: {
                revokedAt: now
              }
            },
            {
              session: dbSession
            }
          );

          return;
        }

        // Revoke the old session atomically.
        const revokeResult = await Session.updateOne(
          {
            _id: existingSession._id,
            refreshTokenHash: tokenHash,
            revokedAt: null,
            expiresAt: { $gt: now }
          },
          {
            $set: {
              revokedAt: now,
              lastUsedAt: now
            }
          },
          {
            session: dbSession
          }
        );

        if (revokeResult.modifiedCount !== 1) {
          conflictDetected = true;
          return;
        }

        // Create the replacement session in the same family.
        const [newSession] = await Session.create(
          [
            {
              userId: existingSession.userId,
              refreshTokenHash: newRefreshTokenHash,
              familyId: existingSession.familyId,
              expiresAt: getRefreshTokenExpiry(),
              userAgent: (
                requestInfo.userAgent ||
                existingSession.userAgent ||
                ""
              ).slice(0, 500),
              ipAddress: (
                requestInfo.ipAddress ||
                existingSession.ipAddress ||
                ""
              ).slice(0, 100)
            }
          ],
          {
            session: dbSession
          }
        );

        // Link the old session to its replacement.
        await Session.updateOne(
          {
            _id: existingSession._id
          },
          {
            $set: {
              replacedBySessionId: newSession._id
            }
          },
          {
            session: dbSession
          }
        );

        rotationResult = {
          userId: existingSession.userId,
          sessionId: newSession._id,
          expiresAt: newSession.expiresAt
        };
      },
      {
        readConcern: {
          level: "snapshot"
        },
        writeConcern: {
          w: "majority"
        },
        readPreference: "primary"
      }
    );

    if (conflictDetected) {
      throw createRefreshConflict();
    }

    if (!rotationResult) {
      return null;
    }

    // Generate the access token after the transaction commits.
    const accessToken = generateAccessToken(
      rotationResult.userId,
      rotationResult.sessionId
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresAt: rotationResult.expiresAt
    };

  } finally {
    await dbSession.endSession();
  }
};

// Revoke all sessions belonging to a user.
// Useful for password changes and account security events.
export const revokeAllUserSessions = async (userId) => {
  const result = await Session.updateMany(
    {
      userId,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date()
      }
    }
  );

  return result.modifiedCount;
};
