
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser
} from "../services/authService.js";

import {
  rotateRefreshToken
} from "../services/tokenService.js";

import {
  setAuthCookies,
  clearAuthCookies,
  
} from "../utils/cookieUtils.js";

import {
  createCsrfToken
} from "../middleware/csrfMiddleware.js";

import { googleLoginUser } from "../services/googleAuthService.js";

// Google Identity Services login. Verify the ID token server-side and issue
// the same HttpOnly cookie-backed session as password login.
export const googleLogin = async (req, res) => {
  const result = await googleLoginUser(req.body.credential, req);
  const csrfToken = createCsrfToken();

  setAuthCookies(
    res,
    result.tokens.accessToken,
    result.tokens.refreshToken,
    csrfToken
  );

  return res.status(200).json({
    success: true,
    message: "Google sign-in successful.",
    user: result.user
  });
};

// Register.
export const register = async (req, res) => {
  const result = await registerUser(req.body, req);

  const csrfToken = createCsrfToken();

  setAuthCookies(
    res,
    result.tokens.accessToken,
    result.tokens.refreshToken,
    csrfToken
  );

  return res.status(201).json({
    success: true,
    message: "Registration successful.",
    user: result.user
  });
};

// Login.
export const login = async (req, res) => {
  const result = await loginUser(req.body, req);

  const csrfToken = createCsrfToken();

  setAuthCookies(
    res,
    result.tokens.accessToken,
    result.tokens.refreshToken,
    csrfToken
  );

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    user: result.user
  });
};

// Refresh access and refresh tokens.
export const refresh = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  const result = await rotateRefreshToken(
    refreshToken,
    {
      userAgent: req.get("user-agent") || "",
      ipAddress: req.ip || ""
    }
  );

  if (!result) {
    clearAuthCookies(res);

    return res.status(401).json({
      success: false,
      message: "Session expired. Please log in again."
    });
  }

  const csrfToken = createCsrfToken();

  setAuthCookies(
    res,
    result.accessToken,
    result.refreshToken,
    csrfToken
  );

  return res.status(200).json({
    success: true,
    message: "Session refreshed successfully."
  });
};

// Logout.
export const logout = async (req, res) => {
  await logoutUser(req.user.sessionId, req.user.id);

  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    message: "Logout successful."
  });
};

// Get current user.
export const getMe = async (req, res) => {
  const user = await getCurrentUser(req.user.id);

  return res.status(200).json({
    success: true,
    user
  });
};
