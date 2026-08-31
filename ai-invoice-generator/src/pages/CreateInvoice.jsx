import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";

import "./CreateInvoice.css";

const API_URL = import.meta.env.VITE_API_URL;

function CreateInvoice() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { getToken } = useAuth();

  // ==========================================
  // FORM DATA
  // ==========================================

  const [formData, setFormData] = useState({
    clientName: "",
    clientEmail: "",
    businessName: "",
    invoiceNumber: "",
    invoiceDate: "",
    dueDate: "",
    description: "",
    amount: "",
    discountRate: "0",
    taxRate: "0",
  });

  const [loading, setLoading] = useState(false);
  const [fetchingInvoice, setFetchingInvoice] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ==========================================
  // EDIT MODE
  // ==========================================

  const isEditMode = Boolean(id);

  // ==========================================
  // FETCH EXISTING INVOICE
  // ==========================================

  useEffect(() => {
    if (!id) {
      return;
    }

    const fetchInvoice = async () => {
      try {
        setFetchingInvoice(true);
        setError("");

        // ==========================================
        // GET CLERK TOKEN
        // ==========================================

        const token = await getToken();

        // ==========================================
        // GET INVOICE
        // ==========================================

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

        // ==========================================
        // SUCCESS
        // ==========================================

        if (response.ok && data.success) {
          const invoice = data.invoice;

          // ==========================================
          // GET AMOUNT
          // ==========================================

          let invoiceAmount = invoice.amount;

          // Older invoices may not have amount.
          // Get it from the first item instead.

          if (
            invoiceAmount === undefined ||
            invoiceAmount === null
          ) {
            invoiceAmount =
              invoice.items?.[0]?.price || "";
          }

          // ==========================================
          // FILL FORM
          // ==========================================

          setFormData({
            clientName: invoice.clientName || "",

            clientEmail: invoice.clientEmail || "",

            businessName: invoice.businessName || "",

            invoiceNumber: invoice.invoiceNumber || "",

            invoiceDate: invoice.invoiceDate || "",

            dueDate: invoice.dueDate || "",

            description:
              invoice.description ||
              invoice.items?.[0]?.description ||
              "",

            amount: invoiceAmount ?? "",
            discountRate:
              invoice.discountPercent ??
              invoice.discountRate ??
              0,
            taxRate:
              invoice.taxPercent ??
              invoice.taxRate ??
              0,
          });
        } else {
          setError(
            data.message ||
              "Invoice not found."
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
        setFetchingInvoice(false);
      }
    };

    fetchInvoice();
  }, [id, getToken]);

  // ==========================================
  // HANDLE INPUT CHANGE
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  // ==========================================
  // CREATE / UPDATE INVOICE
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      // ==========================================
      // GET CLERK TOKEN
      // ==========================================

      const token = await getToken();

      // ==========================================
      // URL + METHOD
      // ==========================================

      const url = isEditMode
        ? `${API_URL}/api/invoices/${id}`
        : `${API_URL}/api/ai/generate`;

      const method = isEditMode
        ? "PUT"
        : "POST";

      // ==========================================
      // SEND REQUEST
      // ==========================================

      const response = await fetch(
        url,
        {
          method: method,

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      console.log(
        "Invoice response:",
        data
      );

      // ==========================================
      // SUCCESS
      // ==========================================

      if (response.ok && data.success) {
        setMessage(
          isEditMode
            ? "Invoice updated successfully!"
            : "Invoice generated successfully!"
        );

        // ==========================================
        // GO TO PREVIEW
        // ==========================================

        const invoiceId =
          data.invoice._id;

        navigate(
          `/invoice-preview/${invoiceId}`
        );
      } else {
        setError(
          data.message ||
            "Something went wrong."
        );
      }
    } catch (error) {
      console.error(
        "Invoice error:",
        error
      );

      setError(
        "Cannot connect to backend. Make sure the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOADING EXISTING INVOICE
  // ==========================================

  if (isEditMode && fetchingInvoice) {
    return (
      <div className="create-invoice-page">
        <div className="invoice-container">
          <div className="invoice-heading">
            <h1>
              Loading Invoice...
            </h1>

            <p>
              Please wait while we load your invoice.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // INVOICE NOT FOUND
  // ==========================================

  if (
    isEditMode &&
    error &&
    !formData.invoiceNumber
  ) {
    return (
      <div className="create-invoice-page">
        <div className="invoice-container">
          <div className="invoice-heading">
            <h1>
              Invoice not found
            </h1>

            <p>
              {error}
            </p>

            <button
              className="generate-button"
              onClick={() =>
                navigate("/dashboard")
              }
            >
              ← Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // LIVE TOTAL PREVIEW
  // ==========================================

  const amountNumber = Number(formData.amount) || 0;
  const discountRateNumber =
    Math.min(
      100,
      Math.max(
        0,
        Number(formData.discountRate) || 0
      )
    );
  const taxRateNumber =
    Math.min(
      100,
      Math.max(
        0,
        Number(formData.taxRate) || 0
      )
    );

  const discountAmount =
    Number(
      ((amountNumber * discountRateNumber) / 100)
        .toFixed(2)
    );

  const taxableAmount =
    Math.max(0, amountNumber - discountAmount);

  const taxAmount =
    Number(
      ((taxableAmount * taxRateNumber) / 100)
        .toFixed(2)
    );

  const finalTotal =
    Number(
      (taxableAmount + taxAmount)
        .toFixed(2)
    );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="create-invoice-page">

      {/* ==========================================
          HEADER
      ========================================== */}

      <header className="invoice-header">

        <button
          className="back-button"
          onClick={() => {
            if (isEditMode) {
              navigate(
                `/invoice-preview/${id}`
              );
            } else {
              navigate("/dashboard");
            }
          }}
        >
          ←{" "}
          {isEditMode
            ? "Invoice"
            : "Dashboard"}
        </button>

        <div className="header-title">
          <span className="header-icon">
            $
          </span>

          <span>
            AI Invoice
          </span>
        </div>

      </header>

      {/* ==========================================
          MAIN
      ========================================== */}

      <main className="invoice-container">

        {/* ==========================================
            HEADING
        ========================================== */}

        <div className="invoice-heading">

          <span className="invoice-badge">
            {isEditMode
              ? "Edit invoice"
              : "AI-powered invoicing"}
          </span>

          <h1>
            {isEditMode
              ? "Edit your invoice"
              : "Create a new invoice"}
          </h1>

          <p>
            {isEditMode
              ? "Update your invoice details and save your changes."
              : "Enter your invoice details and let AI help you generate a professional invoice."}
          </p>

        </div>

        {/* ==========================================
            FORM
        ========================================== */}

        <form
          className="invoice-form"
          onSubmit={handleSubmit}
        >

          {/* ==========================================
              CLIENT DETAILS
          ========================================== */}

          <section className="form-section">

            <h2>
              Client Details
            </h2>

            <div className="form-grid">

              {/* CLIENT NAME */}

              <div className="form-group">

                <label>
                  Client Name
                </label>

                <input
                  type="text"
                  name="clientName"
                  value={formData.clientName}
                  onChange={handleChange}
                  placeholder="John Doe"
                  required
                />

              </div>

              {/* CLIENT EMAIL */}

              <div className="form-group">

                <label>
                  Client Email
                </label>

                <input
                  type="email"
                  name="clientEmail"
                  value={formData.clientEmail}
                  onChange={handleChange}
                  placeholder="john@example.com"
                  required
                />

              </div>

            </div>

          </section>

          {/* ==========================================
              INVOICE DETAILS
          ========================================== */}

          <section className="form-section">

            <h2>
              Invoice Details
            </h2>

            <div className="form-grid">

              {/* BUSINESS */}

              <div className="form-group">

                <label>
                  Business Name
                </label>

                <input
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleChange}
                  placeholder="Your Business"
                  required
                />

              </div>

              {/* INVOICE NUMBER */}

              <div className="form-group">

                <label>
                  Invoice Number
                </label>

                <input
                  type="text"
                  name="invoiceNumber"
                  value={formData.invoiceNumber}
                  onChange={handleChange}
                  placeholder="INV-001"
                  required
                />

              </div>

              {/* INVOICE DATE */}

              <div className="form-group">

                <label>
                  Invoice Date
                </label>

                <input
                  type="date"
                  name="invoiceDate"
                  value={formData.invoiceDate}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* DUE DATE */}

              <div className="form-group">

                <label>
                  Due Date
                </label>

                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

            {/* ==========================================
                DESCRIPTION
            ========================================== */}

            <div className="form-group full-width">

              <label>
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Website development, UI design, consulting..."
                rows="5"
                required
              />

            </div>

            {/* ==========================================
                AMOUNT
            ========================================== */}

            <div className="form-group full-width">

              <label>
                Amount
              </label>

              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="50000"
                min="1"
                required
              />

            </div>

            {/* ==========================================
                TAX + DISCOUNT
            ========================================== */}

            <div className="form-grid totals-input-grid">

              <div className="form-group">

                <label>
                  Discount (%)
                </label>

                <input
                  type="number"
                  name="discountRate"
                  value={formData.discountRate}
                  onChange={handleChange}
                  placeholder="10"
                  min="0"
                  max="100"
                  step="0.01"
                />

              </div>

              <div className="form-group">

                <label>
                  Tax / GST (%)
                </label>

                <input
                  type="number"
                  name="taxRate"
                  value={formData.taxRate}
                  onChange={handleChange}
                  placeholder="18"
                  min="0"
                  max="100"
                  step="0.01"
                />

              </div>

            </div>

            {/* ==========================================
                TOTAL PREVIEW
            ========================================== */}

            <div className="invoice-calculation-preview">

              <div>
                <span>Subtotal</span>
                <strong>
                  ₹{amountNumber.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

              <div>
                <span>
                  Discount ({discountRateNumber}%)
                </span>
                <strong>
                  -₹{discountAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

              <div>
                <span>
                  Tax ({taxRateNumber}%)
                </span>
                <strong>
                  ₹{taxAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

              <div className="calculation-total">
                <span>Total</span>
                <strong>
                  ₹{finalTotal.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

            </div>

          </section>

          {/* ==========================================
              ERROR
          ========================================== */}

          {error && (
            <div className="dashboard-error">
              {error}
            </div>
          )}

          {/* ==========================================
              SUCCESS
          ========================================== */}

          {message && (
            <div className="success-message">
              ✓ {message}
            </div>
          )}

          {/* ==========================================
              SUBMIT BUTTON
          ========================================== */}

          <button
            type="submit"
            className="generate-button"
            disabled={loading}
          >
            {loading
              ? isEditMode
                ? "Updating Invoice..."
                : "Generating Invoice..."
              : isEditMode
                ? "Update Invoice →"
                : "Generate Invoice with AI →"}
          </button>

        </form>

      </main>

    </div>
  );
}

export default CreateInvoice;