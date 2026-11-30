
import app from "./app.js";

import { env } from "./config/env.js";
import {
  connectDatabase,
  disconnectDatabase
} from "./config/database.js";

import logger from "./utils/logger.js";

let server;
let shuttingDown = false;

const startServer = async () => {
  try {
    // Connect to MongoDB before accepting requests.
    await connectDatabase();

    app.locals.databaseReady = true;

    // Start Express.
    server = app.listen(env.port, () => {
      logger.info(
        {
          port: env.port,
          environment: env.nodeEnv
        },
        "AI Invoice Generator backend started"
      );
    });

    server.on("error", (error) => {
      logger.error(
        { err: error },
        "HTTP server error"
      );

      process.exitCode = 1;
    });

  } catch (error) {
    logger.fatal(
      { err: error },
      "Backend startup failed"
    );

    process.exit(1);
  }
};

// Graceful shutdown.
const shutdown = async (signal) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  logger.info(
    { signal },
    "Starting graceful shutdown"
  );

  app.locals.databaseReady = false;

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    await disconnectDatabase();

    logger.info("Backend shutdown completed");

    process.exitCode = 0;

  } catch (error) {
    logger.error(
      { err: error },
      "Error during graceful shutdown"
    );

    process.exitCode = 1;
  }
};

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

// Handle unexpected process errors.
process.on("uncaughtException", (error) => {
  logger.fatal(
    { err: error },
    "Uncaught exception"
  );

  shutdown("uncaughtException");
});

process.on("unhandledRejection", (reason) => {
  logger.fatal(
    { err: reason },
    "Unhandled promise rejection"
  );

  shutdown("unhandledRejection");
});

startServer();
