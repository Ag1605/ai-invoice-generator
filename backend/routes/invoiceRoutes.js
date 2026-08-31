import express from "express";
import { getAuth } from "@clerk/express";

import Invoice from "../models/Invoice.js";

const router = express.Router();


// ==========================================
// GET ALL INVOICES
// ==========================================

router.get("/", async (req, res) => {

  try {

    const { userId } = getAuth(req);

    // Check login
    if (!userId) {

      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login.",
      });

    }

    // Get only invoices belonging to
    // the currently logged-in user
    const invoices = await Invoice.find({
      userId: userId,
    }).sort({
      createdAt: -1,
    });

    return res.json({

      success: true,

      count: invoices.length,

      invoices,

    });

  } catch (error) {

    console.error(
      "Error fetching invoices:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to fetch invoices",

      error: error.message,

    });

  }

});


// ==========================================
// GET SINGLE INVOICE
// ==========================================

router.get("/:id", async (req, res) => {

  try {

    const { userId } = getAuth(req);

    // Check login
    if (!userId) {

      return res.status(401).json({

        success: false,

        message: "Unauthorized. Please login.",

      });

    }

    // Find invoice belonging to
    // current logged-in user
    const invoice = await Invoice.findOne({

      _id: req.params.id,

      userId: userId,

    });

    // Invoice not found
    if (!invoice) {

      return res.status(404).json({

        success: false,

        message: "Invoice not found",

      });

    }

    return res.json({

      success: true,

      invoice,

    });

  } catch (error) {

    console.error(
      "Error fetching invoice:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to fetch invoice",

      error: error.message,

    });

  }

});


// ==========================================
// UPDATE INVOICE
// ==========================================

router.put("/:id", async (req, res) => {

  try {

    console.log("=================================");
    console.log("UPDATE INVOICE REQUEST");
    console.log("=================================");


    // ==========================================
    // GET CLERK USER
    // ==========================================

    const { userId } = getAuth(req);

    console.log(
      "Clerk user ID:",
      userId
    );

    console.log(
      "Invoice ID:",
      req.params.id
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
    // CREATE UPDATED ITEM
    // ==========================================

    const items = [

      {

        description: description,

        quantity: 1,

        price: numericAmount,

      },

    ];


    // ==========================================
    // VALIDATE TAX + DISCOUNT
    // ==========================================

    const numericDiscountRate = Number(discountRate);
    const numericTaxRate = Number(taxRate);

    if (
      !Number.isFinite(numericDiscountRate) ||
      numericDiscountRate < 0 ||
      numericDiscountRate > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount must be between 0 and 100%",
      });
    }

    if (
      !Number.isFinite(numericTaxRate) ||
      numericTaxRate < 0 ||
      numericTaxRate > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Tax must be between 0 and 100%",
      });
    }

    // ==========================================
    // CALCULATE TOTALS
    // ==========================================

    const subtotal = numericAmount;

    const discountAmount = Number(
      ((subtotal * numericDiscountRate) / 100).toFixed(2)
    );

    const taxableAmount =
      subtotal - discountAmount;

    const taxAmount = Number(
      ((taxableAmount * numericTaxRate) / 100).toFixed(2)
    );

    const tax = taxAmount;

    const total = Number(
      (taxableAmount + taxAmount).toFixed(2)
    );


    // ==========================================
    // UPDATE INVOICE
    // ==========================================

    const updatedInvoice =
      await Invoice.findOneAndUpdate(

        {

          _id: req.params.id,

          userId: userId,

        },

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

          discountRate: numericDiscountRate,

          discountAmount,

          taxRate: numericTaxRate,

          taxAmount,

          tax,

          total,

        },

        {

          new: true,

          runValidators: true,

        }

      );


    // ==========================================
    // NOT FOUND
    // ==========================================

    if (!updatedInvoice) {

      return res.status(404).json({

        success: false,

        message: "Invoice not found",

      });

    }


    // ==========================================
    // SUCCESS
    // ==========================================

    console.log(
      "Invoice updated successfully:",
      updatedInvoice._id
    );


    return res.json({

      success: true,

      message: "Invoice updated successfully",

      invoice: updatedInvoice,

    });

  } catch (error) {

    console.error(
      "Error updating invoice:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to update invoice",

      error: error.message,

    });

  }

});


// ==========================================
// MARK INVOICE AS PAID
// ==========================================

router.patch("/:id/pay", async (req, res) => {

  try {

    console.log("=================================");
    console.log("MARK INVOICE AS PAID");
    console.log("=================================");


    // ==========================================
    // GET CLERK USER
    // ==========================================

    const { userId } = getAuth(req);

    console.log(
      "Clerk user ID:",
      userId
    );

    console.log(
      "Invoice ID:",
      req.params.id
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
    // UPDATE STATUS TO PAID
    // ==========================================

    const invoice =
      await Invoice.findOneAndUpdate(

        {

          _id: req.params.id,

          userId: userId,

        },

        {

          status: "Paid",

        },

        {

          new: true,

          runValidators: true,

        }

      );


    // ==========================================
    // NOT FOUND
    // ==========================================

    if (!invoice) {

      return res.status(404).json({

        success: false,

        message: "Invoice not found",

      });

    }


    // ==========================================
    // SUCCESS
    // ==========================================

    console.log(
      "Invoice marked as paid:",
      invoice._id
    );


    return res.json({

      success: true,

      message: "Invoice marked as paid",

      invoice,

    });

  } catch (error) {

    console.error(
      "Error marking invoice as paid:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to mark invoice as paid",

      error: error.message,

    });

  }

});


// ==========================================
// MARK INVOICE AS PENDING
// ==========================================

router.patch("/:id/unpay", async (req, res) => {

  try {

    console.log("=================================");
    console.log("MARK INVOICE AS PENDING");
    console.log("=================================");


    // ==========================================
    // GET CLERK USER
    // ==========================================

    const { userId } = getAuth(req);

    console.log(
      "Clerk user ID:",
      userId
    );

    console.log(
      "Invoice ID:",
      req.params.id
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
    // UPDATE STATUS TO PENDING
    // ==========================================

    const invoice =
      await Invoice.findOneAndUpdate(

        {

          _id: req.params.id,

          userId: userId,

        },

        {

          status: "Pending",

        },

        {

          new: true,

          runValidators: true,

        }

      );


    // ==========================================
    // NOT FOUND
    // ==========================================

    if (!invoice) {

      return res.status(404).json({

        success: false,

        message: "Invoice not found",

      });

    }


    // ==========================================
    // SUCCESS
    // ==========================================

    console.log(
      "Invoice marked as pending:",
      invoice._id
    );


    return res.json({

      success: true,

      message: "Invoice marked as pending",

      invoice,

    });

  } catch (error) {

    console.error(
      "Error marking invoice as pending:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to mark invoice as pending",

      error: error.message,

    });

  }

});


// ==========================================
// DELETE INVOICE
// ==========================================

router.delete("/:id", async (req, res) => {

  try {

    const { userId } = getAuth(req);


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
    // DELETE ONLY USER'S INVOICE
    // ==========================================

    const deletedInvoice =
      await Invoice.findOneAndDelete({

        _id: req.params.id,

        userId: userId,

      });


    // ==========================================
    // NOT FOUND
    // ==========================================

    if (!deletedInvoice) {

      return res.status(404).json({

        success: false,

        message: "Invoice not found",

      });

    }


    // ==========================================
    // SUCCESS
    // ==========================================

    console.log(
      "Invoice deleted successfully:",
      deletedInvoice._id
    );


    return res.json({

      success: true,

      message: "Invoice deleted successfully",

      invoiceId: deletedInvoice._id,

    });

  } catch (error) {

    console.error(
      "Error deleting invoice:",
      error
    );

    return res.status(500).json({

      success: false,

      message: "Failed to delete invoice",

      error: error.message,

    });

  }

});


export default router;