
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

import { sendPasswordResetEmail } from "./emailService.js";
import User from "../models/User.js";
import { revokeAllUserSessions } from "./tokenService.js";
import { env } from "../config/env.js";
import { clearAuthCookies } from "../utils/cookieUtils.js";

const TOKEN_TTL_MS = 30 * 60 * 1000;
const SALT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const genericMessage =
  "If an account exists for that email, a password reset link has been sent.";

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const requestPasswordReset = async (email) => {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();

  // Keep the public response identical for unknown accounts.
  const user = await User.findOne({
    email: normalizedEmail
  });

  if (!user) {
    return { message: genericMessage };
  }

  // Generate a secure, unpredictable reset token.
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  // Save the token before sending the email.
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: expiresAt
      }
    }
  );

  const resetUrl = new URL(
    "/reset-password",
    env.allowedOrigins[0]
  );

  resetUrl.searchParams.set("token", rawToken);

  try {
    if (!env.resendConfigured) {
      throw createError(
        "Password reset email is not configured.",
        503
      );
    }

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl: resetUrl.toString()
    });
  } catch {
    // Clear only the token created by this request.
    // Do not accidentally remove a newer reset token.
    await User.updateOne(
      {
        _id: user._id,
        passwordResetTokenHash: tokenHash
      },
      {
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1
        }
      }
    );

    // Avoid exposing account existence through email failures.
    return { message: genericMessage };
  }

  return { message: genericMessage };
};

export const resetPassword = async (
  rawToken,
  newPassword
) => {
  if (
    typeof rawToken !== "string" ||
    !/^[a-f0-9]{64}$/i.test(rawToken)
  ) {
    throw createError(
      "This password reset link is invalid or expired.",
      400
    );
  }

  if (
    typeof newPassword !== "string" ||
    newPassword.length < 12 ||
    Buffer.byteLength(newPassword, "utf8") > MAX_PASSWORD_BYTES
  ) {
    throw createError(
      "Password must contain at least 12 characters and must not exceed 72 bytes.",
      400
    );
  }

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  // Hash before consuming the token so the database operation
  // remains atomic and the token is not consumed prematurely.
  const passwordHash = await bcrypt.hash(
    newPassword,
    SALT_ROUNDS
  );

  // Atomic one-time token consumption:
  // only one concurrent request can match and update this token.
  const result = await User.findOneAndUpdate(
    {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: now }
    },
    {
      $set: {
        password: passwordHash,
        passwordChangedAt: now
      },
      $unset: {
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1
      }
    },
    {
      new: false,
      projection: { _id: 1 },
      runValidators: true
    }
  );

  if (!result) {
    throw createError(
      "This password reset link is invalid or expired.",
      400
    );
  }

  // Invalidate every existing session after the password changes.
  await revokeAllUserSessions(result._id);

  return {
    userId: result._id.toString()
  };
};

// Clear cookies from the controller after successful reset.
export { clearAuthCookies };
