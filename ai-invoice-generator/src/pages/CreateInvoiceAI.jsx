
import { useState } from "react";
import { Link } from "react-router-dom";

import "./CreateInvoiceAI.css";

function CreateInvoiceAI() {
  const [invoiceText, setInvoiceText] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleGenerate = (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const cleanedText = invoiceText.trim();

    if (!cleanedText) {
      setError("Please enter your invoice details first.");
      return;
    }

    if (cleanedText.length < 20) {
      setError(
        "Please provide a little more detail so the invoice can be created accurately."
      );
      return;
    }

    // Backend text-to-invoice integration will be added
    // during the backend development phase.
    setMessage(
      "Your invoice details are ready. AI generation will be connected in the backend phase."
    );
  };

  const handleClear = () => {
    setInvoiceText("");
    setError("");
    setMessage("");
  };

  const handleExample = () => {
    setInvoiceText(
      "Create an invoice for Rahul Sharma, email rahul@example.com. " +
        "Business: Akshat Web Solutions. Service: Website development. " +
        "Quantity: 1. Price: ₹15000. GST: 18%. Due date: 10 December 2026."
    );

    setError("");
    setMessage("");
  };

  return (
    <div className="ai-invoice-page">
      <header className="ai-invoice-header">
        <Link to="/dashboard" className="ai-invoice-back">
          ← Dashboard
        </Link>

        <div className="ai-invoice-brand">
          <span className="ai-invoice-brand-icon">$</span>
          <span>AI Invoice</span>
        </div>
      </header>

      <main className="ai-invoice-container">
        <div className="ai-invoice-heading">
          <span className="ai-invoice-badge">
            AI POWERED
          </span>

          <h1>Create Invoice with AI</h1>

          <p>
            Describe your client, services, and payment details.
            The AI invoice workflow will turn your text into a
            structured invoice.
          </p>
        </div>

        <form
          className="ai-invoice-form"
          onSubmit={handleGenerate}
        >
          <label htmlFor="invoice-description">
            Invoice Description
          </label>

          <textarea
            id="invoice-description"
            value={invoiceText}
            onChange={(event) => {
              setInvoiceText(event.target.value);
              setError("");
              setMessage("");
            }}
            placeholder="Example: Create an invoice for Rahul Sharma..."
            rows={10}
            maxLength={5000}
          />

          <div className="ai-invoice-text-meta">
            <span>
              Include client details, services, prices, and tax.
            </span>

            <span>{invoiceText.length}/5000</span>
          </div>

          {error && (
            <div className="ai-invoice-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="ai-invoice-success" role="status">
              {message}
            </div>
          )}

          <div className="ai-invoice-form-actions">
            <button
              type="button"
              className="ai-invoice-secondary-btn"
              onClick={handleExample}
            >
              Use Example
            </button>

            <button
              type="button"
              className="ai-invoice-secondary-btn"
              onClick={handleClear}
              disabled={!invoiceText}
            >
              Clear
            </button>

            <button
              type="submit"
              className="ai-invoice-generate-btn"
              disabled={!invoiceText.trim()}
            >
              Generate Invoice →
            </button>
          </div>
        </form>

        <div className="ai-invoice-tip">
          <strong>Tip:</strong> Mention the currency, tax percentage,
          invoice date, and due date whenever possible.
        </div>
      </main>
    </div>
  );
}

export default CreateInvoiceAI;
