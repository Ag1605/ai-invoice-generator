import express from "express";
import { getAuth } from "@clerk/express";
import { Resend } from "resend";

import Invoice from "../models/Invoice.js";

const router = express.Router();

// Resend email service
// The server will still start if the API key is missing.
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// ==========================================
// POST /api/email/send
// ==========================================
router.post("/send", async (req, res) => {
  try {
    // Get logged-in Clerk user
    const { userId } = getAuth(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Get invoice ID from frontend
    const { invoiceId } = req.body;

    if (!invoiceId) {
      return res.status(400).json({
        success: false,
        message: "Invoice ID is required.",
      });
    }

    // Check Resend configuration
    if (!resend) {
      console.error("RESEND_API_KEY is missing.");

      return res.status(500).json({
        success: false,
        message: "Email service is not configured on the server.",
      });
    }

    // Check sender email
    if (!process.env.EMAIL_FROM) {
      console.error("EMAIL_FROM is missing.");

      return res.status(500).json({
        success: false,
        message: "EMAIL_FROM is not configured on the server.",
      });
    }

    // Find invoice belonging to logged-in user
    const invoice = await Invoice.findOne({
      _id: invoiceId,
      userId: userId,
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found.",
      });
    }

    // Make sure client email exists
    if (!invoice.clientEmail) {
      return res.status(400).json({
        success: false,
        message: "Client email is missing.",
      });
    }

    // ==========================================
    // Create invoice item rows
    // ==========================================

    const itemRows = (invoice.items || [])
      .map(
        (item) => `
          <tr>
            <td style="
              padding:8px;
              border-bottom:1px solid #eee;
            ">
              ${escapeHtml(item.description || "Item")}
            </td>

            <td style="
              padding:8px;
              border-bottom:1px solid #eee;
              text-align:center;
            ">
              ${Number(item.quantity || 1)}
            </td>

            <td style="
              padding:8px;
              border-bottom:1px solid #eee;
              text-align:right;
            ">
              ₹${Number(item.price || 0).toFixed(2)}
            </td>
          </tr>
        `
      )
      .join("");

    // ==========================================
    // Email subject
    // ==========================================

    const subject = `Invoice ${
      invoice.invoiceNumber || invoice._id
    }`;

    // ==========================================
    // Email HTML
    // ==========================================

    const html = `
      <div
        style="
          font-family: Arial, sans-serif;
          max-width: 700px;
          margin: auto;
          color: #172554;
        "
      >

        <h1 style="color:#2563eb;">
          ${escapeHtml(invoice.businessName || "Invoice")}
        </h1>

        <p>
          Hello ${escapeHtml(invoice.clientName || "Customer")},
        </p>

        <p>
          Please find your invoice details below.
        </p>

        <div
          style="
            margin:20px 0;
            padding:16px;
            background:#f8fafc;
            border-radius:8px;
          "
        >

          <p>
            <strong>Invoice Number:</strong>
            ${escapeHtml(
              invoice.invoiceNumber || String(invoice._id)
            )}
          </p>

          <p>
            <strong>Invoice Date:</strong>
            ${escapeHtml(invoice.invoiceDate || "")}
          </p>

          <p>
            <strong>Due Date:</strong>
            ${escapeHtml(invoice.dueDate || "")}
          </p>

          <p>
            <strong>Status:</strong>
            ${escapeHtml(invoice.status || "Pending")}
          </p>

        </div>

        <table
          style="
            width:100%;
            border-collapse:collapse;
          "
        >

          <thead>
            <tr style="background:#eff6ff;">

              <th style="padding:10px;text-align:left;">
                Description
              </th>

              <th style="padding:10px;text-align:center;">
                Qty
              </th>

              <th style="padding:10px;text-align:right;">
                Price
              </th>

            </tr>
          </thead>

          <tbody>
            ${itemRows}
          </tbody>

        </table>

        <div
          style="
            margin-top:20px;
            text-align:right;
          "
        >

          <p>
            <strong>Subtotal:</strong>
            ₹${Number(invoice.subtotal || 0).toFixed(2)}
          </p>

          <p>
            <strong>Tax:</strong>
            ₹${Number(invoice.tax || 0).toFixed(2)}
          </p>

          <h2 style="color:#2563eb;">
            Total:
            ₹${Number(invoice.total || 0).toFixed(2)}
          </h2>

        </div>

        <p style="margin-top:30px;">
          Thank you for your business.
        </p>

      </div>
    `;

    // ==========================================
    // Send email using Resend
    // ==========================================

    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: invoice.clientEmail,
      subject: subject,
      html: html,
    });

    // Resend returned an error
    if (result.error) {
      console.error("Resend error:", result.error);

      return res.status(500).json({
        success: false,
        message: "Failed to send invoice email.",
      });
    }

    // ==========================================
    // Success
    // ==========================================

    console.log(
      `Invoice email sent successfully to ${invoice.clientEmail}`
    );

    return res.status(200).json({
      success: true,
      message: "Invoice email sent successfully.",
      emailId: result.data?.id || null,
    });

  } catch (error) {

    console.error("Send invoice email error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send invoice email.",
    });
  }
});

// ==========================================
// Escape HTML characters
// Prevents invoice data from injecting HTML
// ==========================================

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export default router;