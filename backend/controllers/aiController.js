
import mongoose from "mongoose";

import Invoice from "../models/Invoice.js";
import generateInvoiceContent from "../services/geminiService.js";

// Generate AI content for an existing invoice.
export const generateInvoiceAI = async (req, res) => {
  const { invoiceId } = req.params;

  // Validate MongoDB invoice ID.
  if (!mongoose.isValidObjectId(invoiceId)) {
    const error = new Error("Invalid invoice ID.");
    error.status = 400;
    throw error;
  }

  // Find the invoice belonging to the logged-in user.
  const invoice = await Invoice.findOne({
    _id: invoiceId,
    userId: req.user.id
  });

  if (!invoice) {
    const error = new Error("Invoice not found.");
    error.status = 404;
    throw error;
  }

  // Generate professional invoice content using Gemini.
  const aiContent = await generateInvoiceContent(
    invoice.toObject()
  );

  // Save generated content to the existing invoice.
  invoice.aiContent = aiContent;

  await invoice.save();

  return res.status(200).json({
    success: true,
    message: "AI invoice content generated successfully.",
    aiContent,
    invoice
  });
};
