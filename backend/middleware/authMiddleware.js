
import mongoose from "mongoose";

import User from "../models/User.js";
import Session from "../models/Session.js";

import { verifyAccessToken } from "../services/tokenService.js";

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    let decoded;

    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      // Only JWT validation failures should become 401.
      if (
        error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError" ||
        error.name === "NotBeforeError"
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired authentication."
        });
      }

      throw error;
    }

    // Validate identifiers before querying MongoDB.
    if (
      !decoded ||
      typeof decoded.sub !== "string" ||
      typeof decoded.sid !== "string" ||
      !mongoose.isValidObjectId(decoded.sub) ||
      !mongoose.isValidObjectId(decoded.sid)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    // Confirm that the associated session is active.
    const session = await Session.findOne({
      _id: decoded.sid,
      userId: decoded.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired or revoked."
      });
    }

    const user = await User.findById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found."
      });
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      sessionId: session._id.toString(),
      isEmailVerified: user.isEmailVerified
    };

    return next();

  } catch (error) {
    // Database and unexpected errors go to centralized handling.
    return next(error);
  }
};

export default authMiddleware;
