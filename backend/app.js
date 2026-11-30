
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import pinoHttp from "pino-http";

import invoiceRoutes from "./routes/invoiceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import emailRoutes from "./routes/emailRoutes.js";

import { env, isProduction } from "./config/env.js";
import logger from "./utils/logger.js";

const app = express();

// --------------------------------------------------
// Proxy configuration
// --------------------------------------------------

// Trust the Render reverse proxy in production.
// This is required for correct client IP detection
// and secure cookie handling behind Render's proxy.
app.set("trust proxy", isProduction ? 1 : false);

// --------------------------------------------------
// Basic security configuration
// --------------------------------------------------

// Prevent Express from exposing its technology.
app.disable("x-powered-by");

// --------------------------------------------------
// Request logging
// --------------------------------------------------

// Log requests safely.
// Never expose authentication cookies, authorization
// headers, or response cookies in logs.
app.use(
  pinoHttp({
    logger,

    redact: {
      paths: [
        "req.headers.cookie",
        "req.headers.authorization",
        "res.headers.set-cookie"
      ],

      censor: "[REDACTED]"
    }
  })
);

// --------------------------------------------------
// Security headers
// --------------------------------------------------

app.use(helmet());

// --------------------------------------------------
// CORS configuration
// --------------------------------------------------

// Allow only configured frontend origins.
// Credentials are required for cookie-based auth.
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests from tools such as Postman
      // and server-to-server clients without Origin.
      if (!origin) {
        return callback(null, true);
      }

      // Allow only explicitly configured origins.
      if (env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed");

      error.status = 403;

      return callback(error);
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS"
    ],

    allowedHeaders: [
      "Content-Type",
      "X-CSRF-Token"
    ],

    optionsSuccessStatus: 204
  })
);

// --------------------------------------------------
// Request body parsing
// --------------------------------------------------

// Parse JSON requests with a 1 MB size limit.
app.use(
  express.json({
    limit: "1mb"
  })
);

// Parse URL-encoded requests with a 1 MB size limit.
app.use(
  express.urlencoded({
    extended: false,
    limit: "1mb"
  })
);

// --------------------------------------------------
// Cookie parsing
// --------------------------------------------------

app.use(cookieParser());

// --------------------------------------------------
// General API rate limiting
// --------------------------------------------------

// Limit excessive requests to API endpoints.
// Authentication and AI routes should also have
// their own specific rate limits where appropriate.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 300,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

// Apply rate limiting to all API routes.
app.use("/api", apiLimiter);

// --------------------------------------------------
// Root endpoint
// --------------------------------------------------

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "AI Invoice Generator V2 Backend"
  });
});

// --------------------------------------------------
// Health check endpoint
// --------------------------------------------------

// Used to check whether the backend and database
// are ready to accept requests.
app.get("/api/health", (req, res) => {
  const databaseConnected =
    req.app.locals.databaseReady === true;

  return res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,

    message: databaseConnected
      ? "Backend is healthy"
      : "Database is not ready",

    database: databaseConnected
      ? "connected"
      : "disconnected"
  });
});

// --------------------------------------------------
// API routes
// --------------------------------------------------

// Authentication routes.
app.use("/api/auth", authRoutes);

// Invoice creation, editing, deletion and history.
app.use("/api/invoices", invoiceRoutes);

// User business profile.
app.use("/api/profile", profileRoutes);

// Gemini AI invoice generation.
app.use("/api/ai", aiRoutes);

// Invoice email functionality.
app.use("/api/email", emailRoutes);

// --------------------------------------------------
// Unknown route handler
// --------------------------------------------------

// Return a consistent JSON response for invalid routes.
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// --------------------------------------------------
// Centralized error handler
// --------------------------------------------------

// Must remain after all routes and middleware.
app.use((error, req, res, next) => {
  // If the response has already started,
  // delegate the error to Express.
  if (res.headersSent) {
    return next(error);
  }

  let statusCode =
    error.status ||
    error.statusCode ||
    500;

  // Invalid JSON request body.
  if (error.type === "entity.parse.failed") {
    statusCode = 400;
  }

  // Request body exceeded the configured limit.
  if (error.type === "entity.too.large") {
    statusCode = 413;
  }

  // Ensure the status code is valid.
  if (statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }

  // Log server errors without exposing details
  // to the client.
  if (statusCode >= 500) {
    logger.error(
      {
        err: error
      },
      "Internal server error"
    );
  } else {
    logger.warn(
      {
        statusCode,
        message: error.message
      },
      "Request rejected"
    );
  }

  // Send a safe JSON error response.
  return res.status(statusCode).json({
    success: false,

    message: statusCode >= 500
      ? "Internal server error"
      : error.message
  });
});

// --------------------------------------------------
// Export Express application
// --------------------------------------------------

export default app;
