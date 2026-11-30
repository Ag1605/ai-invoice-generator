
import { Resend } from "resend";
import { env } from "../config/env.js";
import logger from "../utils/logger.js";

// Escape dynamic values before inserting them into HTML.
const escapeHtml = (value) => {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
};

// Normalize and validate email addresses.
const normalizeEmail = (value) => {
    if (typeof value !== "string") {
        return null;
    }

    const email = value.trim();

    if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return null;
    }

    return email;
};

// Format monetary values safely.
const formatMoney = (amount, currency = "INR") => {
    const numericAmount = Number(amount ?? 0);

    if (!Number.isFinite(numericAmount)) {
        return `${currency} 0.00`;
    }

    return `${currency} ${numericAmount.toFixed(2)}`;
};

// Format dates without throwing for invalid values.
const formatDate = (dateValue) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not specified";
    }

    return date.toLocaleDateString("en-IN");
};

let resendClient;

// Create the Resend client only when needed.
const getResendClient = () => {
    if (!env.resendApiKey || !env.emailFrom) {
        const error = new Error(
            "Email service is not configured."
        );

        error.status = 503;
        throw error;
    }

    if (!resendClient) {
        resendClient = new Resend(env.resendApiKey);
    }

    return resendClient;
};

// Shared sender for invoice and password-reset emails.
const sendMail = async ({ to, subject, html, text }) => {
    const resend = getResendClient();

    const recipients = Array.isArray(to) ? to : [to];

    const validRecipients = recipients
        .map(normalizeEmail)
        .filter(Boolean);

    if (validRecipients.length === 0) {
        const error = new Error(
            "A valid email recipient is required."
        );

        error.status = 400;
        throw error;
    }

    // Prevent newline-based email header injection.
    const safeSubject = String(subject || "")
        .replace(/[\r\n]/g, " ")
        .trim()
        .slice(0, 200);

    try {
        const { data, error: providerError } =
            await resend.emails.send({
                from: env.emailFrom,
                to: validRecipients,
                subject: safeSubject,
                html,
                text
            });

        if (providerError) {
            logger.error(
                {
                    name: providerError.name,
                    statusCode: providerError.statusCode
                },
                "Resend email delivery failed"
            );

            const error = new Error(
                "Email delivery failed. Please try again later."
            );

            error.status = 502;
            throw error;
        }

        // Do not report success without a provider email ID.
        if (!data?.id) {
            logger.error(
                "Resend returned no email ID."
            );

            const error = new Error(
                "Email delivery could not be confirmed."
            );

            error.status = 502;
            throw error;
        }

        return {
            emailId: data.id
        };
    } catch (providerError) {
        // Re-throw our sanitized application errors.
        if (providerError.status) {
            throw providerError;
        }

        logger.error(
            {
                name: providerError?.name || "Error",
                statusCode: providerError?.statusCode
            },
            "Resend email delivery failed"
        );

        const error = new Error(
            "Email delivery failed. Please try again later."
        );

        error.status = 502;
        throw error;
    }
};

// Validate that password-reset links point to an allowed frontend origin.
const validateResetUrl = (resetUrl) => {
    let parsedUrl;

    try {
        parsedUrl = new URL(resetUrl);
    } catch {
        return false;
    }

    if (
        parsedUrl.protocol !== "https:" &&
        env.nodeEnv === "production"
    ) {
        return false;
    }

    if (
        parsedUrl.username ||
        parsedUrl.password
    ) {
        return false;
    }

    return env.allowedOrigins.includes(parsedUrl.origin);
};

// Send password-reset email.
export const sendPasswordResetEmail = async ({
    to,
    name = "there",
    resetUrl
}) => {
    const recipient = normalizeEmail(to);

    if (!recipient || !resetUrl) {
        const error = new Error(
            "A valid recipient and reset link are required."
        );

        error.status = 400;
        throw error;
    }

    if (!validateResetUrl(resetUrl)) {
        const error = new Error(
            "The password-reset link is invalid."
        );

        error.status = 400;
        throw error;
    }

    const safeName = escapeHtml(name);
    const safeUrl = escapeHtml(resetUrl);

    const html = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;">
            <h2 style="color:#2563eb;">Reset your password</h2>

            <p>Hello ${safeName},</p>

            <p>
                We received a request to reset your
                AI Invoice Generator password.
            </p>

            <p>
                <a
                    href="${safeUrl}"
                    style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;"
                >
                    Reset Password
                </a>
            </p>

            <p>
                This link is one-time use and expires soon.
                If you did not request this, ignore this email.
            </p>

            <p>
                If the button does not work, copy this link
                into your browser:
                <br>
                ${safeUrl}
            </p>
        </div>
    `;

    const text = `Hello ${name},

Reset your AI Invoice Generator password using this link:
${resetUrl}

If you did not request this, ignore this email.`;

    return sendMail({
        to: recipient,
        subject: "Reset your AI Invoice Generator password",
        html,
        text
    });
};

// Send invoice email.
const sendInvoiceEmail = async (invoice) => {
    const clientEmail = normalizeEmail(
        invoice.clientDetails?.email
    );

    if (!clientEmail) {
        const error = new Error(
            "A valid client email address is required."
        );

        error.status = 400;
        throw error;
    }

    const currency = invoice.currency || "INR";

    const businessName =
        invoice.businessDetails?.name || "Your Business";

    const clientName =
        invoice.clientDetails?.name || "Customer";

    const invoiceNumber =
        invoice.invoiceNumber || String(invoice._id);

    // Build invoice item rows safely.
    const itemRows = (invoice.items || [])
        .map((item) => {
            const quantity = Number(item.quantity || 0);
            const unitPrice = Number(item.unitPrice || 0);
            const lineTotal = Number(item.lineTotal || 0);

            return `
                <tr>
                    <td style="padding:10px;border-bottom:1px solid #e5e7eb;">
                        ${escapeHtml(item.description)}
                    </td>

                    <td style="padding:10px;text-align:center;border-bottom:1px solid #e5e7eb;">
                        ${escapeHtml(quantity)}
                    </td>

                    <td style="padding:10px;text-align:right;border-bottom:1px solid #e5e7eb;">
                        ${escapeHtml(formatMoney(unitPrice, currency))}
                    </td>

                    <td style="padding:10px;text-align:right;border-bottom:1px solid #e5e7eb;">
                        ${escapeHtml(formatMoney(lineTotal, currency))}
                    </td>
                </tr>
            `;
        })
        .join("");

    const subject =
        `Invoice ${invoiceNumber} from ${businessName}`;

    const html = `
        <div style="font-family:Arial,sans-serif;max-width:700px;margin:auto;color:#1f2937;">

            <div style="padding:24px;background:#f8fafc;border-radius:10px;">

                <h1 style="margin:0;color:#2563eb;">
                    ${escapeHtml(businessName)}
                </h1>

                <p style="margin-bottom:0;">
                    Invoice ${escapeHtml(invoiceNumber)}
                </p>

            </div>

            <div style="padding:20px 0;">

                <p>Hello ${escapeHtml(clientName)},</p>

                <p>
                    Please find your invoice details below.
                    Thank you for your business.
                </p>

                <p>
                    <strong>Invoice Date:</strong>
                    ${escapeHtml(formatDate(invoice.invoiceDate))}
                </p>

                <p>
                    <strong>Due Date:</strong>
                    ${escapeHtml(formatDate(invoice.dueDate))}
                </p>

                <table style="width:100%;border-collapse:collapse;margin-top:20px;">

                    <thead>
                        <tr style="background:#eff6ff;">
                            <th style="padding:10px;text-align:left;">Description</th>
                            <th style="padding:10px;text-align:center;">Qty</th>
                            <th style="padding:10px;text-align:right;">Unit Price</th>
                            <th style="padding:10px;text-align:right;">Total</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${itemRows}
                    </tbody>

                </table>

                <div style="margin-top:24px;text-align:right;">

                    <p>
                        Subtotal:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.subtotal, currency))}
                        </strong>
                    </p>

                    <p>
                        Discount:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.discountAmount, currency))}
                        </strong>
                    </p>

                    <p>
                        Tax:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.tax, currency))}
                        </strong>
                    </p>

                    <p>
                        Shipping:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.shipping, currency))}
                        </strong>
                    </p>

                    <h2 style="color:#2563eb;">
                        Total:
                        ${escapeHtml(formatMoney(invoice.total, currency))}
                    </h2>

                    <p>
                        Amount Paid:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.amountPaid, currency))}
                        </strong>
                    </p>

                    <p>
                        Balance Due:
                        <strong>
                            ${escapeHtml(formatMoney(invoice.balanceDue, currency))}
                        </strong>
                    </p>

                </div>

                ${
                    invoice.notes
                        ? `<p><strong>Notes:</strong> ${escapeHtml(invoice.notes)}</p>`
                        : ""
                }

                ${
                    invoice.terms
                        ? `<p><strong>Terms:</strong> ${escapeHtml(invoice.terms)}</p>`
                        : ""
                }

                <p style="margin-top:30px;">
                    Thank you for choosing ${escapeHtml(businessName)}.
                </p>

            </div>

        </div>
    `;

    const text = `Invoice ${invoiceNumber} from ${businessName}.
Total: ${formatMoney(invoice.total, currency)}.
Balance due: ${formatMoney(invoice.balanceDue, currency)}.`;

    return sendMail({
        to: clientEmail,
        subject,
        html,
        text
    });
};

export default sendInvoiceEmail;
