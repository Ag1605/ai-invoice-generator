import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { clerkMiddleware } from "@clerk/express";

import aiRoutes from "./backend/routes/aiRoutes.js";
import invoiceRoutes from "./backend/routes/invoiceRoutes.js";
import authRoutes from "./backend/routes/authRoutes.js";


// ==========================================
// LOAD ENVIRONMENT VARIABLES
// ==========================================

dotenv.config();


// ==========================================
// CHECK REQUIRED ENV VARIABLES
// ==========================================

console.log(
  "Clerk Publishable Key loaded:",
  !!process.env.CLERK_PUBLISHABLE_KEY
);

console.log(
  "Clerk Secret Key loaded:",
  !!process.env.CLERK_SECRET_KEY
);

console.log(
  "MongoDB URI loaded:",
  !!process.env.MONGODB_URI
);

console.log(
  "Gemini API Key loaded:",
  !!process.env.GEMINI_API_KEY
);


// ==========================================
// CREATE EXPRESS APP
// ==========================================

const app = express();


// ==========================================
// MIDDLEWARE
// ==========================================

// ======================================================
// CORS CONFIGURATION
// ======================================================

// Frontend URLs that are allowed to communicate with our backend
const allowedOrigins = [
    "http://localhost:5173",                         // Local development
    "https://ai-invoice-generator-ivory.vercel.app" // Production frontend
];

app.use(
    cors({
        origin: function (origin, callback) {

            // Allow requests that don't have an origin
            // Example: Postman, server-to-server requests
            if (!origin) {
                return callback(null, true);
            }

            // Check whether the request comes from an allowed frontend
            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            // Block unknown origins
            return callback(new Error("Not allowed by CORS"));
        },

        // Allow cookies/authentication headers
        credentials: true
    })
);

app.use(
  express.json()
);


// ==========================================
// CLERK AUTHENTICATION
// ==========================================

app.use(
  clerkMiddleware({

    publishableKey:
      process.env.CLERK_PUBLISHABLE_KEY,

    secretKey:
      process.env.CLERK_SECRET_KEY,

  })
);


// ==========================================
// ROUTES
// ==========================================

app.use(
  "/api/ai",
  aiRoutes
);

app.use(
  "/api/invoices",
  invoiceRoutes
);

app.use(
  "/api/auth",
  authRoutes
);


// ==========================================
// TEST BACKEND
// ==========================================

app.get("/", (req, res) => {

  res.status(200).json({

    success: true,

    message:
      "AI Invoice Generator Backend is running",

  });

});


// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {

  res.status(404).json({

    success: false,

    message: "API route not found",

  });

});


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

  console.error(
    "Server error:",
    error
  );

  res.status(500).json({

    success: false,

    message:
      "Something went wrong on the server",

  });

});


// ==========================================
// PORT
// ==========================================

const PORT = process.env.PORT || 5000;


// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {

  try {

    // ==========================================
    // CONNECT MONGODB
    // ==========================================

    await mongoose.connect(
      process.env.MONGODB_URI
    );


    console.log(
      "MongoDB connected successfully"
    );


    // ==========================================
    // START EXPRESS SERVER
    // ==========================================

    app.listen(
      PORT,
      () => {

        console.log(
          `Backend server running on port ${PORT}`
        );

      }
    );

  } catch (error) {

    console.error(
      "MongoDB connection failed:",
      error.message
    );

    // Don't run server if database
    // connection failed
    process.exit(1);

  }

};


// ==========================================
// START APPLICATION
// ==========================================

startServer();