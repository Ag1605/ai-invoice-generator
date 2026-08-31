import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { clerkMiddleware } from "@clerk/express";

import aiRoutes from "./routes/aiRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import emailRoutes from "./routes/emailRoutes.js";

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

console.log(
  "Resend API Key loaded:",
  !!process.env.RESEND_API_KEY
);


// ==========================================
// CREATE EXPRESS APP
// ==========================================

const app = express();


// ==========================================
// CORS CONFIGURATION
// ==========================================

// Local frontend
// Production frontend
// Vercel preview deployments

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://ai-invoice-generator-ivory.vercel.app"
];

app.use(
  cors({
    origin: function (origin, callback) {

      // ==========================================
      // ALLOW REQUESTS WITHOUT ORIGIN
      // ==========================================
      // Useful for Postman and server-to-server
      // requests.

      if (!origin) {
        return callback(null, true);
      }


      // ==========================================
      // ALLOW KNOWN FRONTEND URLS
      // ==========================================

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }


      // ==========================================
      // ALLOW VERCEL PREVIEW DEPLOYMENTS
      // ==========================================

      if (
        /^https:\/\/ai-invoice-generator-[a-z0-9-]+\.vercel\.app$/.test(
          origin
        )
      ) {
        return callback(null, true);
      }


      // ==========================================
      // BLOCK UNKNOWN ORIGINS
      // ==========================================

      console.log(
        "CORS blocked origin:",
        origin
      );

      return callback(
        new Error("Not allowed by CORS")
      );
    },

    credentials: true
  })
);


// ==========================================
// JSON BODY PARSER
// ==========================================

app.use(express.json());


// ==========================================
// CLERK AUTHENTICATION
// ==========================================

app.use(
  clerkMiddleware({
    publishableKey:
      process.env.CLERK_PUBLISHABLE_KEY,

    secretKey:
      process.env.CLERK_SECRET_KEY
  })
);


// ==========================================
// API ROUTES
// ==========================================

// ------------------------------------------
// AI
// ------------------------------------------

app.use(
  "/api/ai",
  aiRoutes
);


// ------------------------------------------
// INVOICES
// ------------------------------------------

app.use(
  "/api/invoices",
  invoiceRoutes
);


// ------------------------------------------
// AUTHENTICATION
// ------------------------------------------

app.use(
  "/api/auth",
  authRoutes
);


// ------------------------------------------
// EMAIL
// ------------------------------------------
// This makes:
//
// POST /api/email/send
//
// available to the frontend.

app.use(
  "/api/email",
  emailRoutes
);


// ==========================================
// TEST BACKEND
// ==========================================

app.get("/", (req, res) => {

  res.status(200).json({
    success: true,
    message:
      "AI Invoice Generator Backend is running"
  });

});


// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {

  res.status(404).json({
    success: false,
    message: "API route not found"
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
      "Something went wrong on the server"
  });

});


// ==========================================
// PORT
// ==========================================

const PORT =
  process.env.PORT || 5000;


// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {

  try {

    // ==========================================
    // CONNECT TO MONGODB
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

    // Stop application if MongoDB fails
    process.exit(1);
  }

};


// ==========================================
// START APPLICATION
// ==========================================

startServer();