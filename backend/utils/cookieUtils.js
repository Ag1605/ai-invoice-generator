
import { env, isProduction } from "../config/env.js";

// Normalize the cookie domain received from environment configuration.
const normalizeCookieDomain = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  let domain = value.trim().toLowerCase();

  // Remove accidental protocol, leading dot, and trailing slash.
  domain = domain
    .replace(/^https?:\/\//, "")
    .replace(/^\./, "")
    .replace(/\/+$/, "");

  // Cookie domain must be a hostname, not a URL or path.
  const validDomain =
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

  if (!validDomain.test(domain)) {
    console.error(
      "Invalid COOKIE_DOMAIN configuration:",
      JSON.stringify(value)
    );

    return undefined;
  }

  return domain;
};

const cookieDomain = normalizeCookieDomain(env.cookieDomain);

const commonCookieOptions = {
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  ...(cookieDomain ? { domain: cookieDomain } : {})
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
