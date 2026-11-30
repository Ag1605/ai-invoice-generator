
import mongoose from "mongoose";

import Invoice from "../models/Invoice.js";
import sendInvoiceEmail from "../services/emailService.js";

// POST /api/email/send/:invoiceId
export const sendInvoice = async (req, res) => {
    // Get invoice ID from the URL.
    const { invoiceId } = req.params;

    // Validate MongoDB invoice ID.
    if (!mongoose.isValidObjectId(invoiceId)) {
        const error = new Error("A valid invoice ID is required.");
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

    // Validate the recipient email before sending.
    const recipientEmail = invoice.clientDetails?.email?.trim();

    if (!recipientEmail) {
        const error = new Error(
            "Please add a valid client email before sending the invoice."
        );

        error.status = 400;
        throw error;
    }

    // Send the invoice using the configured email service.
    const result = await sendInvoiceEmail(invoice);

    return res.status(200).json({
        success: true,
        message: "Invoice email sent successfully.",
        emailId: result.emailId
    });
};
