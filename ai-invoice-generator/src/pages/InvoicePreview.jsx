import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import html2pdf from "html2pdf.js";

import "./InvoicePreview.css";

const API_URL = import.meta.env.VITE_API_URL;


function InvoicePreview() {

  const { id } = useParams();

  const navigate = useNavigate();

  const { getToken } = useAuth();


  const invoiceRef = useRef(null);


  const [invoice, setInvoice] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [downloading, setDownloading] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const [sendingEmail, setSendingEmail] = useState(false);


  // ==========================================
  // FETCH INVOICE
  // ==========================================

  useEffect(() => {

    if (!id) {
      return;
    }


    const fetchInvoice = async () => {

      try {

        setLoading(true);

        setError("");


        const token = await getToken();


        const response = await fetch(
          `${API_URL}/api/invoices/${id}`,
          {
            method: "GET",

            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );


        const data = await response.json();


        if (response.ok && data.success) {

          setInvoice(data.invoice);

        } else {

          setError(
            data.message ||
            "Invoice not found"
          );

        }

      } catch (error) {

        console.error(
          "Error fetching invoice:",
          error
        );


        setError(
          "Cannot connect to backend."
        );

      } finally {

        setLoading(false);

      }

    };


    fetchInvoice();

  }, [id, getToken]);


  // ==========================================
  // CHANGE STATUS
  // ==========================================

  const handleStatusChange = async () => {

    if (!invoice) {
      return;
    }


    try {

      setUpdatingStatus(true);


      const token = await getToken();


      const isPaid =
        invoice.status === "Paid";


      const endpoint = isPaid

        ? `${API_URL}/api/invoices/${id}/unpay`

        : `${API_URL}/api/invoices/${id}/pay`;


      const response = await fetch(
        endpoint,
        {
          method: "PATCH",

          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );


      const data = await response.json();


      if (response.ok && data.success) {

        setInvoice(data.invoice);

      } else {

        alert(
          data.message ||
          "Failed to update invoice status."
        );

      }

    } catch (error) {

      console.error(
        "Status update error:",
        error
      );


      alert(
        "Cannot connect to backend."
      );

    } finally {

      setUpdatingStatus(false);

    }

  };


  // ==========================================
  // SEND INVOICE EMAIL
  // ==========================================

  const handleSendEmail = async () => {
    if (!invoice) {
      return;
    }

    if (!invoice.clientEmail) {
      alert("Client email is missing.");
      return;
    }

    try {
      setSendingEmail(true);

      const token = await getToken();

      const response = await fetch(
        `${API_URL}/api/email/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            invoiceId: id,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        alert("Invoice email sent successfully!");
      } else {
        alert(
          data.message ||
          "Failed to send invoice email."
        );
      }
    } catch (error) {
      console.error("Send email error:", error);
      alert("Cannot connect to backend.");
    } finally {
      setSendingEmail(false);
    }
  };


  // ==========================================
  // DELETE INVOICE
  // ==========================================

  const handleDelete = async () => {

    if (!invoice) {
      return;
    }


    const confirmed = window.confirm(

      "Are you sure you want to delete this invoice?\n\n" +
      "This action cannot be undone."

    );


    if (!confirmed) {
      return;
    }


    try {

      setDeleting(true);


      const token = await getToken();


      const response = await fetch(
        `${API_URL}/api/invoices/${id}`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );


      const data = await response.json();


      if (response.ok && data.success) {

        alert("Invoice deleted successfully.");

        navigate("/dashboard");

      } else {

        alert(
          data.message ||
          "Failed to delete invoice."
        );

      }

    } catch (error) {

      console.error(
        "Delete invoice error:",
        error
      );


      alert(
        "Cannot connect to backend."
      );

    } finally {

      setDeleting(false);

    }

  };


  // ==========================================
  // PRINT
  // ==========================================

  const handlePrint = () => {

    window.print();

  };


  // ==========================================
  // DOWNLOAD PDF
  // ==========================================

  const handleDownloadPDF = async () => {

    if (!invoiceRef.current) {
      return;
    }


    try {

      setDownloading(true);


      const options = {

        margin: 0,

        filename:
          `invoice-${invoice.invoiceNumber || invoice._id}.pdf`,

        image: {
          type: "jpeg",
          quality: 0.98,
        },

        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
        },

        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },

      };


      await html2pdf()

        .set(options)

        .from(invoiceRef.current)

        .save();


    } catch (error) {

      console.error(
        "PDF download error:",
        error
      );


      alert(
        "Failed to download PDF."
      );

    } finally {

      setDownloading(false);

    }

  };


  // ==========================================
  // NO ID
  // ==========================================

  if (!id) {

    return (

      <div className="invoice-empty-page">

        <h1>
          No invoice found
        </h1>

        <p>
          No invoice ID was provided.
        </p>

        <Link to="/dashboard">
          Go to Dashboard
        </Link>

      </div>

    );

  }


  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {

    return (

      <div className="invoice-empty-page">

        <h1>
          Loading Invoice...
        </h1>

        <p>
          Please wait.
        </p>

      </div>

    );

  }


  // ==========================================
  // ERROR
  // ==========================================

  if (error || !invoice) {

    return (

      <div className="invoice-empty-page">

        <h1>
          No invoice found
        </h1>

        <p>
          {error ||
            "Invoice could not be found."}
        </p>

        <Link to="/dashboard">
          Go to Dashboard
        </Link>

      </div>

    );

  }


  // ==========================================
  // INVOICE DATA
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

    aiContent,

    status,
    subtotal,
    discountPercent,
    discount,
    taxPercent,
    tax,
    // Backward compatibility with older invoices.
    discountRate,
    discountAmount,
    taxRate,
    taxAmount,
    items,

  } = invoice;


  // ==========================================
  // AMOUNT
  // ==========================================

  const invoiceAmount =
    Number(
      amount ??
      items?.[0]?.price ??
      subtotal ??
      0
    );

  const invoiceSubtotal =
    Number(
      subtotal ??
      invoiceAmount
    );

  const invoiceDiscountRate =
    Number(
      discountPercent ??
      discountRate ??
      0
    );

  const invoiceDiscountAmount =
    Number(
      discount ??
      discountAmount ??
      (
        invoiceSubtotal *
        invoiceDiscountRate /
        100
      )
    );

  const invoiceTaxRate =
    Number(
      taxPercent ??
      taxRate ??
      0
    );

  const invoiceTaxAmount =
    Number(
      tax ??
      taxAmount ??
      (
        (invoiceSubtotal - invoiceDiscountAmount) *
        invoiceTaxRate /
        100
      )
    );

  const invoiceTotal =
    Number(
      invoice.total ??
      (
        invoiceSubtotal -
        invoiceDiscountAmount +
        invoiceTaxAmount
      )
    );


  // ==========================================
  // STATUS
  // ==========================================

  const invoiceStatus =
    status || "Pending";


  const isPaid =
    invoiceStatus === "Paid";


  // ==========================================
  // RENDER
  // ==========================================

  return (

    <div className="invoice-preview-page">


      {/* ==========================================
          HEADER
      ========================================== */}

      <header className="preview-header">


        <Link
          to="/dashboard"
          className="preview-logo"
        >

          <span>
            $
          </span>

          AI Invoice

        </Link>


        <div className="preview-actions">


          {/* EDIT */}

          <Link
            to={`/create-invoice/${id}`}
            className="edit-invoice-btn"
          >

            ← Edit Invoice

          </Link>


          {/* STATUS */}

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

              : "Mark as Paid"

            }

          </button>


          {/* PRINT */}

          <button
            type="button"
            className="print-invoice-btn"
            onClick={handlePrint}
          >

            🖨 Print Invoice

          </button>


          {/* SEND EMAIL */}

          <button
            type="button"
            className="print-invoice-btn"
            onClick={handleSendEmail}
            disabled={sendingEmail}
          >
            {sendingEmail
              ? "Sending..."
              : "📧 Send Invoice"}
          </button>

          {/* PDF */}

          <button
            type="button"
            className="download-pdf-btn"
            onClick={handleDownloadPDF}
            disabled={downloading}
          >

            {downloading
              ? "Creating PDF..."
              : "📄 Download PDF"}

          </button>


          {/* DELETE */}

          <button
            type="button"
            className="delete-invoice-btn"
            onClick={handleDelete}
            disabled={deleting}
          >

            {deleting
              ? "Deleting..."
              : "🗑 Delete Invoice"}

          </button>

        </div>

      </header>


      {/* ==========================================
          MAIN
      ========================================== */}

      <main className="preview-main">


        <div
          ref={invoiceRef}
          className="invoice-paper"
        >


          {/* ==========================================
              INVOICE HEADER
          ========================================== */}

          <div className="invoice-paper-top">


            <div>

              <h1>
                INVOICE
              </h1>


              <p className="invoice-number">
                #{invoiceNumber}
              </p>

            </div>


            <div className="invoice-business">

              <h2>
                {businessName}
              </h2>


              <p>
                Professional Services
              </p>

            </div>

          </div>


          <div className="invoice-divider"></div>


          {/* ==========================================
              BILL INFORMATION
          ========================================== */}

          <div className="invoice-info">


            <div>

              <span className="invoice-info-label">
                BILLED TO
              </span>


              <h3>
                {clientName}
              </h3>


              <p>
                {clientEmail}
              </p>

            </div>


            <div className="invoice-dates">


              <div>

                <span>
                  Invoice Date
                </span>


                <strong>
                  {invoiceDate}
                </strong>

              </div>


              <div>

                <span>
                  Due Date
                </span>


                <strong>
                  {dueDate}
                </strong>

              </div>

            </div>

          </div>


          {/* ==========================================
              STATUS
          ========================================== */}

          <div className="invoice-status-row">

            <span className="invoice-status-label">
              STATUS
            </span>


            <span
              className={`invoice-status-badge ${
                isPaid
                  ? "status-paid"
                  : "status-pending"
              }`}
            >

              {invoiceStatus}

            </span>

          </div>


          {/* ==========================================
              ITEMS
          ========================================== */}

          <div className="preview-items">


            <div className="preview-items-header">

              <span>
                Description
              </span>

              <span>
                Qty
              </span>

              <span>
                Price
              </span>

              <span>
                Amount
              </span>

            </div>


            <div className="preview-item">

              <span>
                {description}
              </span>


              <span>
                1
              </span>


              <span>

                ₹
                {invoiceAmount.toLocaleString(
                  "en-IN"
                )}

              </span>


              <span>

                ₹
                {invoiceAmount.toLocaleString(
                  "en-IN"
                )}

              </span>

            </div>

          </div>


          {/* ==========================================
              TOTAL
          ========================================== */}

          <div className="preview-bottom">


            <div className="invoice-thank-you">

              <h3>
                Thank you for your business!
              </h3>


              <p>

                We appreciate your trust and
                look forward to working with you
                again.

              </p>

            </div>


            <div className="preview-total">


              <div>

                <span>
                  Subtotal
                </span>


                <strong>

                  ₹
                  {invoiceAmount.toLocaleString(
                    "en-IN"
                  )}

                </strong>

              </div>


              <div>

                <span>
                  Discount ({invoiceDiscountRate}%)
                </span>


                <strong>
                  -₹
                  {invoiceDiscountAmount.toLocaleString(
                    "en-IN",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}
                </strong>

              </div>


              <div>

                <span>
                  Tax / GST ({invoiceTaxRate}%)
                </span>


                <strong>
                  ₹
                  {invoiceTaxAmount.toLocaleString(
                    "en-IN",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}
                </strong>

              </div>


              <div className="preview-grand-total">

                <span>
                  Total
                </span>


                <strong>

                  ₹
                  {invoiceTotal.toLocaleString(
                    "en-IN",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}

                </strong>

              </div>

            </div>

          </div>


          {/* ==========================================
              AI CONTENT
          ========================================== */}

          {aiContent && (

            <div className="ai-generated-content">

              <h2>
                AI Generated Content
              </h2>


              <div className="ai-content-text">

                {aiContent}

              </div>

            </div>

          )}


          {/* ==========================================
              FOOTER
          ========================================== */}

          <div className="invoice-paper-footer">

            <span>
              Generated with AI Invoice
            </span>


            <span>
              Professional • Simple • Smart
            </span>

          </div>


        </div>

      </main>

    </div>

  );

}


export default InvoicePreview;