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
    console.log("Invoice request received");
    console.log("=================================");


    // ==========================================
    // GET CLERK USER
    // ==========================================

    const { userId } = getAuth(req);


    console.log(
      "Clerk user ID:",
      userId
    );


    // ==========================================
    // CHECK LOGIN
    // ==========================================

    if (!userId) {

      return res.status(401).json({

        success: false,

        message: "Unauthorized. Please login.",

      });

    }


    // ==========================================
    // GET DATA FROM FRONTEND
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

    } = req.body;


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

      !amount

    ) {

      return res.status(400).json({

        success: false,

        message: "Please fill in all invoice fields",

      });

    }


    // ==========================================
    // CONVERT AMOUNT
    // ==========================================

    const numericAmount = Number(amount);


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

    const tax = 0;

    const total = subtotal + tax;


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
Amount: ₹${numericAmount}

Generate:

1. A professional invoice title.
2. A professional description of the work.
3. A short payment note.
4. A polite payment reminder.

Keep the response professional, concise and suitable for a real business invoice.

`;


    // ==========================================
    // GEMINI
    // ==========================================

    const response =
      await ai.models.generateContent({

        model: "gemini-3.6-flash",

        contents: prompt,

      });


    const aiContent = response.text;


    console.log(
      "Gemini generated successfully"
    );


    // ==========================================
    // SAVE TO MONGODB
    // ==========================================

    const newInvoice = await Invoice.create({

      // ==========================================
      // CLERK USER
      // ==========================================

      userId: userId,


      // ==========================================
      // INVOICE STATUS
      // ==========================================

      status: "Pending",


      // ==========================================
      // BUSINESS DETAILS
      // ==========================================

      businessName,

      businessEmail: "",

      businessAddress: "",


      // ==========================================
      // CLIENT DETAILS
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

      tax,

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
      "Invoice saved successfully"
    );


    console.log(
      "Invoice ID:",
      newInvoice._id
    );


    console.log(
      "Invoice status:",
      newInvoice.status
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

    console.error(
      "================================="
    );

    console.error(
      "INVOICE ERROR"
    );

    console.error(error);

    console.error(
      "================================="
    );


    return res.status(500).json({

      success: false,

      message: "Failed to generate invoice",

      error: error.message,

    });

  }

});


export default router;