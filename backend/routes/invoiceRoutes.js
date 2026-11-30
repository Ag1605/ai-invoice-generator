
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  originMiddleware,
  csrfMiddleware
} from "../middleware/csrfMiddleware.js";

import {
  createInvoiceSchema,
  updateInvoiceSchema
} from "../validators/invoiceValidators.js";

import {
  createInvoice,
  getInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice
} from "../controllers/invoiceController.js";

const router = express.Router();

// All invoice routes require authentication.
router.use(authMiddleware);

// Read invoice history.
router.get("/", getInvoices);

// Create invoice.
router.post(
  "/",
  originMiddleware,
  csrfMiddleware,
  validate(createInvoiceSchema),
  createInvoice
);

// Read one invoice.
router.get("/:id", getInvoiceById);

// Update invoice.
router.patch(
  "/:id",
  originMiddleware,
  csrfMiddleware,
  validate(updateInvoiceSchema),
  updateInvoice
);

// Delete invoice.
router.delete(
  "/:id",
  originMiddleware,
  csrfMiddleware,
  deleteInvoice
);

export default router;
