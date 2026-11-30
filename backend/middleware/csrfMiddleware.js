
import crypto from "node:crypto";

import { env } from "../config/env.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const createCsrfToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// Validate the Origin header when a browser supplies it.
// Requests without Origin remain usable for Postman and server clients.
export const originMiddleware = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("Origin");

  if (!origin) {
    return next();
  }

  if (!env.allowedOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed."
    });
  }

  return next();
};

// Validate the double-submit CSRF cookie and header.
export const csrfMiddleware = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.get("X-CSRF-Token");

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string"
  ) {
    return res.status(403).json({
      success: false,
      message: "CSRF token missing."
    });
  }

  if (
    !/^[a-f0-9]{64}$/i.test(cookieToken) ||
    !/^[a-f0-9]{64}$/i.test(headerToken)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid CSRF token."
    });
  }

  const cookieBuffer = Buffer.from(cookieToken, "hex");
  const headerBuffer = Buffer.from(headerToken, "hex");

  if (
    cookieBuffer.length !== headerBuffer.length ||
    !crypto.timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    return res.status(403).json({
      success: false,
      message: "CSRF validation failed."
    });
  }

  return next();
};
