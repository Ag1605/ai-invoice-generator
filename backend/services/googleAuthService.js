import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";

import User from "../models/User.js";
import { createSession } from "./tokenService.js";
import { env } from "../config/env.js";

const SALT_ROUNDS = 12;
const googleClient = env.googleClientId
  ? new OAuth2Client(env.googleClientId)
  : null;

const authError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const safeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  business: user.business,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt
});

export const googleLoginUser = async (credential, req) => {
  if (!googleClient || !env.googleClientId) {
    throw authError("Google sign-in is not configured on the backend.", 503);
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId
    });
    payload = ticket.getPayload();
  } catch {
    throw authError("Google sign-in could not be verified. Please try again.", 401);
  }

  if (
    !payload ||
    typeof payload.sub !== "string" ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw authError("Google account email is not verified.", 401);
  }

  const email = payload.email.trim().toLowerCase();
  let user = await User.findOne({ email });

  if (!user) {
    // Existing User schema requires a password. Google users receive a random,
    // unshared password hash; they can set a password later using Forgot Password.
    const randomPassword = crypto.randomBytes(48).toString("base64url");
    const passwordHash = await bcrypt.hash(randomPassword, SALT_ROUNDS);

    try {
      const preferredName = String(
        payload.name || payload.given_name || email.split("@")[0] || "Google User"
      ).trim().slice(0, 100);
      const safeName = preferredName.length >= 2 ? preferredName : "Google User";

      user = await User.create({
        name: safeName,
        email,
        password: passwordHash,
        isEmailVerified: true
      });
    } catch (error) {
      // A concurrent first Google sign-in may have created the unique email first.
      if (error.code !== 11000) throw error;
      user = await User.findOne({ email });
    }
  }

  if (!user) {
    throw authError("Unable to create or find your account. Please try again.", 500);
  }

  // Google has verified ownership of this email, so mark an existing matching
  // email/password account as verified and sign in to that same account.
  if (!user.isEmailVerified) {
    user.isEmailVerified = true;
    await user.save();
  }

  const tokens = await createSession(user, {
    userAgent: req.get("user-agent") || "",
    ipAddress: req.ip || ""
  });

  return {
    user: safeUser(user),
    tokens
  };
};
