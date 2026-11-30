
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum([
    "development",
    "test",
    "production"
  ]).default("development"),

  PORT: z.coerce.number()
    .int()
    .min(1)
    .max(65535)
    .default(5000),

  MONGODB_URI: z.string().min(1),

  FRONTEND_URLS: z.string().optional(),

  LOG_LEVEL: z.enum([
    "fatal", "error", "warn",
    "info", "debug", "trace", "silent"
  ]).default("info"),

  // Authentication secrets
  JWT_ACCESS_SECRET: z.string().min(32),

  // Cookie configuration
  COOKIE_DOMAIN: z.string().optional(),

  // Existing integrations
  GEMINI_API_KEY: z.string().optional(),
  SMTP_USER: z.string().email().optional(),
  SMTP_APP_PASSWORD: z.string().optional(),

  // Gmail OAuth2 credentials (backend only; never expose the secret or refresh token to Vite).
  GMAIL_USER: z.string().email().optional(),
  GMAIL_CLIENT_ID: z.string().optional(),
  GMAIL_CLIENT_SECRET: z.string().optional(),
  GMAIL_REFRESH_TOKEN: z.string().optional(),

  // Resend is the active email provider for password reset and invoices.
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional()
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment configuration:",
    result.error.flatten().fieldErrors
  );

  process.exit(1);
}

const parsed = result.data;

const allowedOrigins = (
  parsed.FRONTEND_URLS ||
  (parsed.NODE_ENV === "development"
    ? "http://localhost:5173,http://localhost:5174"
    : "")
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (
  parsed.NODE_ENV === "production" &&
  allowedOrigins.length === 0
) {
  console.error("FRONTEND_URLS is required in production.");
  process.exit(1);
}

export const env = {
  nodeEnv: parsed.NODE_ENV,
  port: parsed.PORT,
  mongoUri: parsed.MONGODB_URI,
  allowedOrigins,
  logLevel: parsed.LOG_LEVEL,

  jwtAccessSecret: parsed.JWT_ACCESS_SECRET,

  cookieDomain: parsed.COOKIE_DOMAIN || undefined,

  geminiApiKey: parsed.GEMINI_API_KEY || "",
  smtpUser: parsed.GMAIL_USER || parsed.SMTP_USER || "",
  smtpAppPassword: (parsed.SMTP_APP_PASSWORD || "").replaceAll(" ", ""),
  gmailClientId: parsed.GMAIL_CLIENT_ID || "",
  gmailClientSecret: parsed.GMAIL_CLIENT_SECRET || "",
  gmailRefreshToken: parsed.GMAIL_REFRESH_TOKEN || "",
  googleClientId: parsed.GMAIL_CLIENT_ID || "",
  gmailOAuthConfigured: Boolean(
    parsed.GMAIL_USER &&
    parsed.GMAIL_CLIENT_ID &&
    parsed.GMAIL_CLIENT_SECRET &&
    parsed.GMAIL_REFRESH_TOKEN
  ),

  // Resend email delivery (backend only).
  resendApiKey: parsed.RESEND_API_KEY || "",
  emailFrom: parsed.EMAIL_FROM || "",
  resendConfigured: Boolean(parsed.RESEND_API_KEY && parsed.EMAIL_FROM)
};

export const isProduction = env.nodeEnv === "production";
export const isDevelopment = env.nodeEnv === "development";
