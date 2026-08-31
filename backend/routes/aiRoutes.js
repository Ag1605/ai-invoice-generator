import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { getAuth } from "@clerk/express";

import Invoice from "../models/Invoice.js";

dotenv.config();

const router = express.Router();

// ==========================================
// GEMINI CLIENT
// ==========================================

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ==========================================
// TEST ROUTE
// ==========================================

router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "AI route is working",
  });
});

// ==========================================
// GENERATE + SAVE INVOICE
// ==========================================

router.post("/generate", async (req, res) => {
  try {
    console.log("=================================");
    console.log("INVOICE REQUEST RECEIVED");
    console.log("=================================");

    // ==========================================
    // GET CLERK USER
    // ==========================================

    const { userId } = getAuth(req);

    console.log("Clerk user ID:", userId);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login.",
      });
    }

    // ==========================================
    // GET DATA
    // ==========================================

    const {
      clientName,
      clientEmail,
      businessName,
      invoiceNumber,
      invoiceDate,
      dueDate,
      description,
      amount,
      discountRate,
      taxRate,
    } = req.body;

    console.log("Invoice data received:", {
      clientName,
      clientEmail,
      businessName,
      invoiceNumber,
      amount,
      discountRate,
      taxRate,
    });

    // ==========================================
    // VALIDATION
    // ==========================================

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

    // ==========================================
    // CONVERT VALUES
    // ==========================================

    const numericAmount = Number(amount);

    const numericDiscountRate =
      Number(discountRate) || 0;

    const numericTaxRate =
      Number(taxRate) || 0;

    // ==========================================
    // VALIDATE AMOUNT
    // ==========================================

    if (
      isNaN(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Amount must be a valid number greater than 0",
      });
    }

    // ==========================================
    // VALIDATE DISCOUNT
    // ==========================================

    if (
      isNaN(numericDiscountRate) ||
      numericDiscountRate < 0 ||
      numericDiscountRate > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Discount must be between 0 and 100",
      });
    }

    // ==========================================
    // VALIDATE TAX
    // ==========================================

    if (
      isNaN(numericTaxRate) ||
      numericTaxRate < 0 ||
      numericTaxRate > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Tax must be between 0 and 100",
      });
    }

    // ==========================================
    // CREATE ITEM
    // ==========================================

    const items = [
      {
        description: description,
        quantity: 1,
        price: numericAmount,
      },
    ];

    // ==========================================
    // CALCULATE TOTALS
    // ==========================================

    const subtotal = numericAmount;

    const discountAmount =
      (subtotal * numericDiscountRate) / 100;

    const amountAfterDiscount =
      subtotal - discountAmount;

    const taxAmount =
      (amountAfterDiscount * numericTaxRate) / 100;

    const total =
      amountAfterDiscount + taxAmount;

    console.log("=================================");
    console.log("INVOICE CALCULATION");
    console.log("=================================");
    console.log("Subtotal:", subtotal);
    console.log("Discount Rate:", numericDiscountRate);
    console.log("Discount Amount:", discountAmount);
    console.log("Tax Rate:", numericTaxRate);
    console.log("Tax Amount:", taxAmount);
    console.log("Total:", total);
    console.log("=================================");

    // ==========================================
    // GEMINI PROMPT
    // ==========================================

    const prompt = `
You are a professional invoice assistant.

Create professional content for this invoice.

Invoice Information:

Client Name: ${clientName}
Client Email: ${clientEmail}
Business Name: ${businessName}
Invoice Number: ${invoiceNumber}
Invoice Date: ${invoiceDate}
Due Date: ${dueDate}
Description: ${description}

Subtotal: ₹${subtotal.toFixed(2)}
Discount: ${numericDiscountRate}% (₹${discountAmount.toFixed(2)})
Tax/GST: ${numericTaxRate}% (₹${taxAmount.toFixed(2)})
Final Total: ₹${total.toFixed(2)}

Generate:

1. A professional invoice title.
2. A professional description of the work.
3. A short payment note.
4. A polite payment reminder.

Keep the response professional, concise and suitable for a real business invoice.
`;

    // ==========================================
    // GENERATE AI CONTENT
    // ==========================================

    let aiContent = "";

    try {
      const response =
        await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
        });

      aiContent =
        response.text || "";

      console.log(
        "Gemini generated successfully"
      );
    } catch (aiError) {
      // ==========================================
      // AI FAILURE FALLBACK
      // ==========================================

      console.error(
        "Gemini generation failed:",
        aiError
      );

      // We still create the invoice.
      // This prevents the whole invoice
      // creation process from failing
      // just because AI is temporarily
      // unavailable.

      aiContent = `
Professional Invoice

Thank you for your business.

Please make payment according to the invoice due date.

Invoice Total: ₹${total.toFixed(2)}
`;
    }

    // ==========================================
    // SAVE TO MONGODB
    // ==========================================

    const newInvoice =
      await Invoice.create({
        // ==========================================
        // USER
        // ==========================================

        userId: userId,

        // ==========================================
        // STATUS
        // ==========================================

        status: "Pending",

        // ==========================================
        // BUSINESS
        // ==========================================

        businessName,
        businessEmail: "",
        businessAddress: "",

        // ==========================================
        // CLIENT
        // ==========================================

        clientName,
        clientEmail,
        clientAddress: "",

        // ==========================================
        // INVOICE DETAILS
        // ==========================================

        invoiceNumber,
        invoiceDate,
        dueDate,

        // ==========================================
        // ITEMS
        // ==========================================

        items,

        // ==========================================
        // TOTALS
        // ==========================================

        subtotal,

        discountRate:
          numericDiscountRate,

        discountAmount,

        taxRate:
          numericTaxRate,

        taxAmount,

        // Keep old tax field
        tax: taxAmount,

        total,

        // ==========================================
        // DESCRIPTION
        // ==========================================

        description,

        // ==========================================
        // AI CONTENT
        // ==========================================

        aiContent,
      });

    console.log(
      "Invoice saved successfully:",
      newInvoice._id
    );

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(201).json({
      success: true,

      message:
        "Invoice generated and saved successfully",

      invoice: newInvoice,

      aiContent,
    });
  } catch (error) {
    // ==========================================
    // GLOBAL ERROR
    // ==========================================

    console.error(
      "================================="
    );

    console.error(
      "INVOICE GENERATION ERROR"
    );

    console.error(error);

    console.error(
      "================================="
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to generate invoice",

      error:
        error.message,
    });
  }
});

export default router;