
import express from "express";
import rateLimit from "express-rate-limit";

import authMiddleware from "../middleware/authMiddleware.js";
import {
    originMiddleware,
    csrfMiddleware
} from "../middleware/csrfMiddleware.js";

import { sendInvoice } from "../controllers/emailController.js";

const router = express.Router();

// Limit invoice email requests to 20 per hour per client.
const emailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many email requests. Please try again later."
    }
});

// All email routes require an authenticated user.
router.use(authMiddleware);

// POST /api/email/send/:invoiceId
router.post(
    "/send/:invoiceId",
    emailLimiter,
    originMiddleware,
    csrfMiddleware,
    sendInvoice
);

export default router;
