
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Session from "../models/Session.js";
import { createSession } from "./tokenService.js";

const SALT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

// Used to reduce timing differences when an email doesn't exist.
const DUMMY_PASSWORD_HASH_PROMISE = bcrypt.hash(
  "dummy-login-password-never-used",
  SALT_ROUNDS
);

const createAuthError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getSafeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  business: user.business,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt
});

const createUserSession = async (user, req) => {
  const tokens = await createSession(user, {
    userAgent: req.get("user-agent") || "",
    ipAddress: req.ip || ""
  });

  return {
    user: getSafeUser(user),
    tokens
  };
};

export const registerUser = async (data, req) => {
  const email = data.email.trim().toLowerCase();

  if (
    Buffer.byteLength(data.password, "utf8") >
    MAX_PASSWORD_BYTES
  ) {
    throw createAuthError(
      "Password exceeds the allowed length.",
      400
    );
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw createAuthError(
      "Unable to register with these details.",
      409
    );
  }

  const hashedPassword = await bcrypt.hash(
    data.password,
    SALT_ROUNDS
  );

  let user;

  try {
    user = await User.create({
      name: data.name,
      email,
      password: hashedPassword,
      isEmailVerified: false
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createAuthError(
        "Unable to register with these details.",
        409
      );
    }

    throw error;
  }

  // If session creation fails, keep the account.
  // The user can retry by logging in.
  return createUserSession(user, req);
};

export const loginUser = async (data, req) => {
  const email = data.email.trim().toLowerCase();

  const user = await User.findOne({ email }).select("+password");

  const passwordIsTooLong =
    Buffer.byteLength(data.password, "utf8") >
    MAX_PASSWORD_BYTES;

  if (!user || passwordIsTooLong) {
    const dummyHash = await DUMMY_PASSWORD_HASH_PROMISE;

    await bcrypt.compare(
      passwordIsTooLong
        ? "invalid-password-placeholder"
        : data.password,
      dummyHash
    );

    throw createAuthError(
      "Invalid email or password.",
      401
    );
  }

  const passwordMatches = await bcrypt.compare(
    data.password,
    user.password
  );

  if (!passwordMatches) {
    throw createAuthError(
      "Invalid email or password.",
      401
    );
  }

  return createUserSession(user, req);
};

export const logoutUser = async (sessionId, userId) => {
  if (!sessionId || !userId) {
    return;
  }

  await Session.updateOne(
    {
      _id: sessionId,
      userId,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date()
      }
    }
  );
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw createAuthError(
      "User account not found.",
      404
    );
  }

  return getSafeUser(user);
};
