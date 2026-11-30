
import { env, isProduction } from "../config/env.js";

const commonCookieOptions = {
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  ...(env.cookieDomain
    ? { domain: env.cookieDomain }
    : {})
};

export const setAuthCookies = (
  res,
  accessToken,
  refreshToken,
  csrfToken
) => {
  res.cookie("accessToken", accessToken, {
    ...commonCookieOptions,
    httpOnly: true,
    path: "/",
    maxAge: 15 * 60 * 1000
  });

  res.cookie("refreshToken", refreshToken, {
    ...commonCookieOptions,
    httpOnly: true,
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.cookie("csrfToken", csrfToken, {
    ...commonCookieOptions,
    httpOnly: false,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
};

export const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", {
    ...commonCookieOptions,
    httpOnly: true,
    path: "/"
  });

  res.clearCookie("refreshToken", {
    ...commonCookieOptions,
    httpOnly: true,
    path: "/api/auth"
  });

  res.clearCookie("csrfToken", {
    ...commonCookieOptions,
    httpOnly: false,
    path: "/"
  });
};
