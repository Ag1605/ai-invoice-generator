
import mongoose from "mongoose";

import { env } from "./env.js";
import logger from "../utils/logger.js";

mongoose.set("strictQuery", true);

export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
      minPoolSize: 0
    });

    logger.info("MongoDB connected successfully");

  } catch (error) {
    logger.error(
      { err: error },
      "MongoDB connection failed"
    );

    throw error;
  }
};

// Monitor database connection errors.
mongoose.connection.on("error", (error) => {
  logger.error(
    { err: error },
    "MongoDB connection error"
  );
});

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB disconnected");
});

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();

    logger.info("MongoDB disconnected successfully");
  }
};
