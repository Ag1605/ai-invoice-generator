
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  originMiddleware,
  csrfMiddleware
} from "../middleware/csrfMiddleware.js";

import {
  generateInvoiceAI
} from "../controllers/aiController.js";

const router = express.Router();

// Every AI endpoint requires a valid logged-in user.
router.use(authMiddleware);

// Generate AI content for an existing invoice.
router.post(
  "/generate/:invoiceId",
  originMiddleware,
  csrfMiddleware,
  generateInvoiceAI
);

export default router;
