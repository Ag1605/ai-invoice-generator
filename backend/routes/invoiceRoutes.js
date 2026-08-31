import express from "express";
import mongoose from "mongoose";
import { getAuth } from "@clerk/express";
import Invoice from "../models/Invoice.js";

const router = express.Router();

function getUserId(req) {
  return getAuth(req).userId;
}

function sendUnauthorized(res) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized. Please login.",
  });
}

// GET ALL INVOICES
router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    const invoices = await Invoice.find({ userId }).sort({ createdAt: -1 });

    return res.json({ success: true, count: invoices.length, invoices });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoices",
      error: error.message,
    });
  }
});

// GET SINGLE INVOICE
router.get("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice ID" });
    }

    const invoice = await Invoice.findOne({ _id: req.params.id, userId });

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.json({ success: true, invoice });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoice",
      error: error.message,
    });
  }
});

// UPDATE INVOICE
// Accepts both the current frontend names (discountPercent/taxPercent)
// and the older names (discountRate/taxRate) so old invoices/code do not break.
router.put("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice ID" });
    }

    // Allow the status button to use this same endpoint as well.
    if (
      req.body.status &&
      !req.body.clientName &&
      !req.body.amount &&
      !req.body.invoiceNumber
    ) {
      if (!["Pending", "Paid", "Overdue"].includes(req.body.status)) {
        return res.status(400).json({ success: false, message: "Invalid invoice status" });
      }

      const statusUpdated = await Invoice.findOneAndUpdate(
        { _id: req.params.id, userId },
        { status: req.body.status },
        { new: true, runValidators: true }
      );

      if (!statusUpdated) {
        return res.status(404).json({ success: false, message: "Invoice not found" });
      }

      return res.json({
        success: true,
        message: "Invoice status updated successfully",
        invoice: statusUpdated,
      });
    }

    const {
      clientName,
      clientEmail,
      businessName,
      invoiceNumber,
      invoiceDate,
      dueDate,
      description,
      amount,
    } = req.body;

    if (
      !clientName ||
      !clientEmail ||
      !businessName ||
      !invoiceNumber ||
      !invoiceDate ||
      !dueDate ||
      !description ||
      amount === undefined ||
      amount === null ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all invoice fields",
      });
    }

    const numericAmount = Number(amount);
    const rawDiscount = req.body.discountPercent ?? req.body.discountRate ?? 0;
    const rawTax = req.body.taxPercent ?? req.body.taxRate ?? 0;
    const numericDiscountPercent = Number(rawDiscount);
    const numericTaxPercent = Number(rawTax);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid number greater than 0",
      });
    }

    if (
      !Number.isFinite(numericDiscountPercent) ||
      numericDiscountPercent < 0 ||
      numericDiscountPercent > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount must be between 0 and 100%",
      });
    }

    if (
      !Number.isFinite(numericTaxPercent) ||
      numericTaxPercent < 0 ||
      numericTaxPercent > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Tax must be between 0 and 100%",
      });
    }

    const subtotal = Number(numericAmount.toFixed(2));
    const discount = Number(
      ((subtotal * numericDiscountPercent) / 100).toFixed(2)
    );
    const taxableAmount = Number((subtotal - discount).toFixed(2));
    const tax = Number(
      ((taxableAmount * numericTaxPercent) / 100).toFixed(2)
    );
    const total = Number((taxableAmount + tax).toFixed(2));

    const items = [
      {
        description,
        quantity: 1,
        price: subtotal,
      },
    ];

    const updatedInvoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId },
      {
        clientName,
        clientEmail,
        businessName,
        invoiceNumber,
        invoiceDate,
        dueDate,
        description,
        items,
        subtotal,
        discountPercent: numericDiscountPercent,
        discount,
        taxPercent: numericTaxPercent,
        tax,
        total,
      },
      { new: true, runValidators: true }
    );

    if (!updatedInvoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    console.log("Invoice updated successfully:", updatedInvoice._id);

    return res.json({
      success: true,
      message: "Invoice updated successfully",
      invoice: updatedInvoice,
    });
  } catch (error) {
    console.error("Error updating invoice:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update invoice",
      error: error.message,
    });
  }
});

// MARK AS PAID
router.patch("/:id/pay", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId },
      { status: "Paid" },
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.json({ success: true, message: "Invoice marked as paid", invoice });
  } catch (error) {
    console.error("Error marking invoice as paid:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark invoice as paid",
      error: error.message,
    });
  }
});

// MARK AS PENDING
router.patch("/:id/unpay", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId },
      { status: "Pending" },
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.json({ success: true, message: "Invoice marked as pending", invoice });
  } catch (error) {
    console.error("Error marking invoice as pending:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark invoice as pending",
      error: error.message,
    });
  }
});

// DELETE INVOICE
router.delete("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return sendUnauthorized(res);

    const deletedInvoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      userId,
    });

    if (!deletedInvoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.json({
      success: true,
      message: "Invoice deleted successfully",
      invoiceId: deletedInvoice._id,
    });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete invoice",
      error: error.message,
    });
  }
});

export default router;
