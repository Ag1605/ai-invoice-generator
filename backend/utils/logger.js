
import pino from "pino";

import { env } from "../config/env.js";

const logger = pino({
  level: env.logLevel,

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
      "*.password",
      "*.token",
      "*.refreshToken",
      "*.accessToken",
      "*.secret"
    ],
    censor: "[REDACTED]"
  },

  timestamp: pino.stdTimeFunctions.isoTime,

  ...(env.nodeEnv === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard"
          }
        }
      }
    : {})
});

export default logger;
