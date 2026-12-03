import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./CreateInvoiceAI.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

function getCsrfToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("csrfToken="));
  return cookie ? decodeURIComponent(cookie.substring("csrfToken=".length)) : "";
}

function CreateInvoiceAI() {
  const navigate = useNavigate();
  const [invoiceText, setInvoiceText] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (loading) return;

    const description = invoiceText.trim();
    setError("");
    setMessage("");

    if (description.length < 20) {
      setError("Please provide at least 20 characters of invoice details.");
      return;
    }

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
      setError("Security token missing. Refresh the page and try again.");
      return;
    }

    setLoading(true);
    setMessage("Gemini is extracting your invoice details. This may take a few seconds...");

    try {
      const response = await fetch(`${API_URL}/api/ai/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        credentials: "include",
        body: JSON.stringify({ description })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        const validationDetails = Array.isArray(data.errors)
          ? data.errors.map((item) => item.message).join(" ")
          : "";
        throw new Error([data.message, validationDetails].filter(Boolean).join(": ") || "Unable to generate invoice.");
      }

      if (!data.invoice?._id) {
        throw new Error("The invoice was generated, but the server did not return its ID.");
      }

      navigate(`/invoice-preview/${data.invoice._id}`);
    } catch (err) {
      setMessage("");
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setInvoiceText("");
    setError("");
    setMessage("");
  };

  const handleExample = () => {
    setInvoiceText(
      "Create an invoice for Rahul Sharma, email rahul@example.com. Service: Website development. Quantity: 1. Unit price: 15000 INR. GST: 18%. Due date: 10 December 2026."
    );
    setError("");
    setMessage("");
  };

  return (
    <div className="ai-invoice-page">
      <header className="ai-invoice-header">
        <Link to="/dashboard" className="ai-invoice-back">← Dashboard</Link>
        <div className="ai-invoice-brand"><span className="ai-invoice-brand-icon">$</span><span>AI Invoice</span></div>
      </header>

      <main className="ai-invoice-container">
        <div className="ai-invoice-heading">
          <span className="ai-invoice-badge">AI POWERED</span>
          <h1>Create Invoice with AI</h1>
          <p>Describe your client, services, and payment details. Gemini will turn your description into a saved invoice.</p>
        </div>

        <form className="ai-invoice-form" onSubmit={handleGenerate}>
          <label htmlFor="invoice-description">Invoice Description</label>
          <textarea
            id="invoice-description"
            value={invoiceText}
            onChange={(event) => { setInvoiceText(event.target.value); setError(""); setMessage(""); }}
            placeholder="Example: Create an invoice for Rahul Sharma, website development, quantity 1, price ₹15000, GST 18%, due date 10 December..."
            rows={10}
            maxLength={5000}
            disabled={loading}
          />

          <div className="ai-invoice-text-meta">
            <span>Include client details, services, prices, and tax.</span>
            <span>{invoiceText.length}/5000</span>
          </div>

          {error && <div className="ai-invoice-error" role="alert">{error}</div>}
          {message && <div className="ai-invoice-success" role="status">{message}</div>}

          <div className="ai-invoice-form-actions">
            <button type="button" className="ai-invoice-secondary-btn" onClick={handleExample} disabled={loading}>Use Example</button>
            <button type="button" className="ai-invoice-secondary-btn" onClick={handleClear} disabled={!invoiceText || loading}>Clear</button>
            <button type="submit" className="ai-invoice-generate-btn" disabled={!invoiceText.trim() || loading}>
              {loading ? "Generating Invoice..." : "Generate Invoice →"}
            </button>
          </div>
        </form>

        <div className="ai-invoice-tip"><strong>Tip:</strong> Mention the currency, tax percentage, invoice date, and due date whenever possible.</div>
      </main>
    </div>
  );
}

export default CreateInvoiceAI;
