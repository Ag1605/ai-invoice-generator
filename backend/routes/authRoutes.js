
import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  googleLogin,
  logout,
  getMe,
  refresh
} from "../controllers/authController.js";
import {
  forgotPassword,
  resetPasswordController
} from "../controllers/passwordResetController.js";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleLoginSchema
} from "../validators/authValidators.js";

import { validate } from "../middleware/validateMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  csrfMiddleware,
  originMiddleware
} from "../middleware/csrfMiddleware.js";

const router = express.Router();

const createAuthLimiter = (limit) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Try again later."
  }
});

const registerLimiter = createAuthLimiter(5);
const loginLimiter = createAuthLimiter(10);
const googleLoginLimiter = createAuthLimiter(10);
const passwordResetLimiter = createAuthLimiter(5);

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many refresh attempts. Please try again later."
  }
});

// Register.
router.post(
  "/register",
  registerLimiter,
  originMiddleware,
  validate(registerSchema),
  register
);

// Login.
router.post(
  "/login",
  loginLimiter,
  originMiddleware,
  validate(loginSchema),
  login
);

// Google Identity Services login.
router.post(
  "/google",
  googleLoginLimiter,
  originMiddleware,
  validate(googleLoginSchema),
  googleLogin
);

// Password recovery endpoints.
router.post(
  "/forgot-password",
  passwordResetLimiter,
  originMiddleware,
  validate(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  originMiddleware,
  validate(resetPasswordSchema),
  resetPasswordController
);

// Refresh session.
router.post(
  "/refresh",
  refreshLimiter,
  originMiddleware,
  csrfMiddleware,
  refresh
);

// Logout.
router.post(
  "/logout",
  originMiddleware,
  csrfMiddleware,
  authMiddleware,
  logout
);

// Current user.
router.get(
  "/me",
  authMiddleware,
  getMe
);

export default router;
