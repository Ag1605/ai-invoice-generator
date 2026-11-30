
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import html2pdf from "html2pdf.js";

import "./InvoicePreview.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// Read the CSRF token from the readable cookie.
const getCsrfToken = () => {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  return cookie
    ? decodeURIComponent(cookie.substring("csrfToken=".length))
    : "";
};

// Common API request helper.
const apiRequest = async (endpoint, options = {}) => {
  const method = options.method || "GET";

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  if (!["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) {
    const csrfToken = getCsrfToken();

    if (!csrfToken) {
      throw new Error(
        "CSRF token is missing. Please refresh the page and try again."
      );
    }

    headers["X-CSRF-Token"] = csrfToken;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || "The request could not be completed."
    );
  }

  return data;
};

const getEffectiveInvoiceStatus = (invoice) => {
  const amountPaid = Number(invoice.amountPaid || 0);
  const total = Number(invoice.total || 0);
  const balanceDue = Number(
    invoice.balanceDue ?? Math.max(0, total - amountPaid)
  );

  if (balanceDue <= 0) {
    return "Paid";
  }

  if (invoice.dueDate) {
    const dueDate = new Date(invoice.dueDate);

    if (
      !Number.isNaN(dueDate.getTime()) &&
      dueDate.getTime() < Date.now()
    ) {
      return "Overdue";
    }
  }

  return "Pending";
};

// Format dates.
const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Format currency.
const formatMoney = (amount, currency = "INR") => {
  const value = Number(amount || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
};

function InvoicePreview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const invoiceRef = useRef(null);

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [downloading, setDownloading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  // ==========================================
  // FETCH INVOICE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadInvoice = async () => {
      if (!id) {
        setError("No invoice ID was provided.");
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest(`/api/invoices/${id}`, {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setInvoice(data.invoice);
          setError("");
        }
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Fetch invoice error:", err);

        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load invoice.");
          setInvoice(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadInvoice();

    return () => controller.abort();
  }, [id, reloadKey]);

  // ==========================================
  // RETRY FETCH
  // ==========================================

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setInvoice(null);
    setReloadKey((previous) => previous + 1);
  };

  // ==========================================
  // CHANGE PAYMENT STATUS
  // ==========================================

  const handleStatusChange = async () => {
    if (!invoice || updatingStatus) return;

    try {
      setUpdatingStatus(true);

      const isPaid = invoice.status === "Paid";

      const data = await apiRequest(`/api/invoices/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          amountPaid: isPaid ? 0 : Number(invoice.total),
        }),
      });

      setInvoice(data.invoice);
    } catch (err) {
      console.error("Status update error:", err);

      window.alert(
        err.message || "Failed to update invoice status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ==========================================
  // GENERATE / REGENERATE GEMINI CONTENT
  // ==========================================

  const handleGenerateAI = async () => {
    if (!invoice || generatingAI) return;

    try {
      setGeneratingAI(true);
      setAiError("");

      const data = await apiRequest(`/api/ai/generate/${id}`, {
        method: "POST",
      });

      if (!data.invoice && !data.aiContent) {
        throw new Error("Gemini completed, but no generated content was returned.");
      }

      setInvoice(data.invoice || {
        ...invoice,
        aiContent: data.aiContent,
      });
    } catch (err) {
      console.error("Gemini content generation error:", err);
      setAiError(
        err.message || "AI content could not be generated. Please try again."
      );
    } finally {
      setGeneratingAI(false);
    }
  };

  // ==========================================
  // SEND INVOICE EMAIL
  // ==========================================

  const handleSendEmail = async () => {
    if (!invoice || sendingEmail) return;

    if (!invoice.clientDetails?.email) {
      window.alert("Client email is missing.");
      return;
    }

    try {
      setSendingEmail(true);

      const data = await apiRequest(`/api/email/send/${id}`, {
        method: "POST",
      });

      window.alert(
        data.message || "Invoice email sent successfully."
      );
    } catch (err) {
      console.error("Send email error:", err);

      window.alert(
        err.message || "Failed to send invoice email."
      );
    } finally {
      setSendingEmail(false);
    }
  };

  // ==========================================
  // DELETE INVOICE
  // ==========================================

  const handleDelete = async () => {
    if (!invoice || deleting) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this invoice?\n\nThis action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      await apiRequest(`/api/invoices/${id}`, {
        method: "DELETE",
      });

      window.alert("Invoice deleted successfully.");

      navigate("/dashboard");
    } catch (err) {
      console.error("Delete invoice error:", err);

      window.alert(
        err.message || "Failed to delete invoice."
      );
    } finally {
      setDeleting(false);
    }
  };

  // ==========================================
  // PRINT INVOICE
  // ==========================================

  const handlePrint = () => {
    window.print();
  };

  // ==========================================
  // DOWNLOAD PDF
  // ==========================================

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current || downloading) return;

    try {
      setDownloading(true);

      const options = {
        margin: 8,

        filename: `invoice-${invoice.invoiceNumber || invoice._id}.pdf`,

        image: {
          type: "jpeg",
          quality: 0.98,
        },

        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
        },

        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },

        pagebreak: {
          mode: ["css", "legacy"],
        },
      };

      await html2pdf()
        .set(options)
        .from(invoiceRef.current)
        .save();
    } catch (err) {
      console.error("PDF download error:", err);

      window.alert(
        "Failed to download PDF. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================
  // NO INVOICE ID
  // ==========================================

  if (!id) {
    return (
      <div className="invoice-empty-page">
        <h1>No invoice found</h1>
        <p>No invoice ID was provided.</p>
        <Link to="/dashboard">Go to Dashboard</Link>
      </div>
    );
  }

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="invoice-empty-page">
        <h1>Loading Invoice...</h1>
        <p>Please wait.</p>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error || !invoice) {
    return (
      <div className="invoice-empty-page">
        <h1>Unable to load invoice</h1>

        <p>
          {error || "Invoice could not be found."}
        </p>

        <button type="button" onClick={handleRetry}>
          Try Again
        </button>

        <Link to="/dashboard">Go to Dashboard</Link>
      </div>
    );
  }

  // ==========================================
  // INVOICE DATA
  // ==========================================

  const business = invoice.businessDetails || {};
  const client = invoice.clientDetails || {};

  const items = Array.isArray(invoice.items)
    ? invoice.items
    : [];

  const currency = invoice.currency || "INR";

  const invoiceStatus = getEffectiveInvoiceStatus(invoice);
  const isPaid = invoiceStatus === "Paid";

  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discountAmount || 0);
  const tax = Number(invoice.tax || 0);
  const shipping = Number(invoice.shipping || 0);
  const total = Number(invoice.total || 0);
  const amountPaid = Number(invoice.amountPaid || 0);

  const balanceDue = Number(
    invoice.balanceDue ?? total - amountPaid
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="invoice-preview-page">

      {/* Header and actions */}

      <header className="preview-header">
        <Link to="/dashboard" className="preview-logo">
          <span>$</span>
          AI Invoice
        </Link>

        <div className="preview-actions">

          <Link
            to={`/create-invoice/${id}`}
            className="edit-invoice-btn"
          >
            ← Edit Invoice
          </Link>

          <button
            type="button"
            className={
              isPaid
                ? "status-action-btn pending-action"
                : "status-action-btn paid-action"
            }
            onClick={handleStatusChange}
            disabled={updatingStatus}
          >
            {updatingStatus
              ? "Updating..."
              : isPaid
                ? "Mark as Pending"
                : "Mark as Paid"}
          </button>

          <button
            type="button"
            className="print-invoice-btn"
            onClick={handleGenerateAI}
            disabled={generatingAI}
          >
            {generatingAI
              ? "Generating AI..."
              : invoice.aiContent
                ? "Regenerate AI"
                : "Generate AI Content"}
          </button>

          <button
            type="button"
            className="print-invoice-btn"
            onClick={handlePrint}
          >
            Print Invoice
          </button>

          <button
            type="button"
            className="print-invoice-btn"
            onClick={handleSendEmail}
            disabled={sendingEmail}
          >
            {sendingEmail ? "Sending..." : "Send Invoice"}
          </button>

          <button
            type="button"
            className="download-pdf-btn"
            onClick={handleDownloadPDF}
            disabled={downloading}
          >
            {downloading ? "Creating PDF..." : "Download PDF"}
          </button>

          <button
            type="button"
            className="delete-invoice-btn"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete Invoice"}
          </button>

        </div>
      </header>

      {aiError && (
        <div className="dashboard-error" role="alert">
          {aiError}
        </div>
      )}

      {/* Invoice document */}

      <main className="preview-main">
        <div ref={invoiceRef} className="invoice-paper">

          {/* Business and invoice heading */}

          <div className="invoice-paper-top">
            <div>
              <h1>INVOICE</h1>

              <p className="invoice-number">
                #{invoice.invoiceNumber}
              </p>
            </div>

            <div className="invoice-business">
              {business.logoUrl && (
                <img
                  src={business.logoUrl}
                  alt={`${business.name || "Business"} logo`}
                  style={{
                    maxWidth: "130px",
                    maxHeight: "70px",
                    objectFit: "contain",
                    marginBottom: "10px",
                  }}
                />
              )}

              <h2>{business.name || "Your Business"}</h2>

              {business.email && <p>{business.email}</p>}
              {business.phone && <p>{business.phone}</p>}
              {business.address && <p>{business.address}</p>}
              {business.taxId && <p>Tax ID: {business.taxId}</p>}
            </div>
          </div>

          <div className="invoice-divider" />

          {/* Client and dates */}

          <div className="invoice-info">
            <div>
              <span className="invoice-info-label">
                BILLED TO
              </span>

              <h3>{client.name || "Client"}</h3>

              {client.email && <p>{client.email}</p>}
              {client.phone && <p>{client.phone}</p>}
              {client.address && <p>{client.address}</p>}
            </div>

            <div className="invoice-dates">
              <div>
                <span>Invoice Date</span>
                <strong>{formatDate(invoice.invoiceDate)}</strong>
              </div>

              <div>
                <span>Due Date</span>
                <strong>{formatDate(invoice.dueDate)}</strong>
              </div>
            </div>
          </div>

          {/* Status */}

          <div className="invoice-status-row">
            <span className="invoice-status-label">
              STATUS
            </span>

            <span
              className={`invoice-status-badge ${
                isPaid ? "status-paid" : "status-pending"
              }`}
            >
              {invoiceStatus}
            </span>
          </div>

          {/* Invoice items */}

          <div className="preview-items">
            <div className="preview-items-header">
              <span>Description</span>
              <span>Qty</span>
              <span>Unit Price</span>
              <span>Amount</span>
            </div>

            {items.map((item, index) => (
              <div
                className="preview-item"
                key={item._id || index}
              >
                <span>{item.description}</span>

                <span>{Number(item.quantity || 0)}</span>

                <span>
                  {formatMoney(item.unitPrice, currency)}
                </span>

                <span>
                  {formatMoney(
                    item.lineTotal ??
                      Number(item.quantity || 0) *
                        Number(item.unitPrice || 0),
                    currency
                  )}
                </span>
              </div>
            ))}

            {items.length === 0 && (
              <div className="preview-item">
                <span>No invoice items found.</span>
                <span>—</span>
                <span>—</span>
                <span>—</span>
              </div>
            )}
          </div>

          {/* Totals */}

          <div className="preview-bottom">
            <div className="invoice-thank-you">
              <h3>Thank you for your business!</h3>

              <p>
                We appreciate your trust and look forward to
                working with you again.
              </p>
            </div>

            <div className="preview-total">
              <div>
                <span>Subtotal</span>
                <strong>{formatMoney(subtotal, currency)}</strong>
              </div>

              {discount > 0 && (
                <div>
                  <span>
                    Discount
                    {invoice.discountType === "percentage"
                      ? ` (${invoice.discountValue}%)`
                      : ""}
                  </span>

                  <strong>
                    -{formatMoney(discount, currency)}
                  </strong>
                </div>
              )}

              <div>
                <span>Tax / GST</span>
                <strong>{formatMoney(tax, currency)}</strong>
              </div>

              {shipping > 0 && (
                <div>
                  <span>Shipping</span>
                  <strong>{formatMoney(shipping, currency)}</strong>
                </div>
              )}

              <div className="preview-grand-total">
                <span>Total</span>
                <strong>{formatMoney(total, currency)}</strong>
              </div>

              {amountPaid > 0 && (
                <div>
                  <span>Amount Paid</span>
                  <strong>{formatMoney(amountPaid, currency)}</strong>
                </div>
              )}

              <div>
                <span>Balance Due</span>
                <strong>{formatMoney(balanceDue, currency)}</strong>
              </div>
            </div>
          </div>

          {/* Notes and payment terms */}

          {(invoice.notes || invoice.terms) && (
            <div className="ai-generated-content">
              {invoice.notes && (
                <>
                  <h2>Notes</h2>
                  <p className="ai-content-text">
                    {invoice.notes}
                  </p>
                </>
              )}

              {invoice.terms && (
                <>
                  <h2>Payment Terms</h2>
                  <p className="ai-content-text">
                    {invoice.terms}
                  </p>
                </>
              )}
            </div>
          )}

          {/* Gemini-generated content */}

          {invoice.aiContent && (
            <div className="ai-generated-content">
              <h2>AI Generated Content</h2>

              <div className="ai-content-text">
                {invoice.aiContent}
              </div>
            </div>
          )}

          {/* Footer */}

          <div className="invoice-paper-footer">
            <span>Generated with AI Invoice</span>
            <span>Professional • Simple • Smart</span>
          </div>

        </div>
      </main>
    </div>
  );
}

export default InvoicePreview;
