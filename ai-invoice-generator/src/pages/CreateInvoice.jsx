
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./CreateInvoice.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const today = new Date().toISOString().split("T")[0];

const emptyItem = () => ({
  description: "",
  quantity: 1,
  unitPrice: 0,
  taxPercent: 18,
});

function getCsrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
}

async function apiRequest(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    ...(options.headers || {}),
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    headers["X-CSRF-Token"] = getCsrfToken();
  }

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function roundMoney(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function calculateItemAmounts(item) {
  const quantity = Number(item.quantity || 0);
  const unitPrice = Number(item.unitPrice || 0);
  const taxPercent = Number(item.taxPercent || 0);

  const lineSubtotal = roundMoney(quantity * unitPrice);
  const lineTax = roundMoney((lineSubtotal * taxPercent) / 100);

  return {
    lineSubtotal,
    lineTax,
    lineTotal: roundMoney(lineSubtotal + lineTax),
  };
}

function formatMoney(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return today;
  return new Date(value).toISOString().split("T")[0];
}

function CreateInvoice() {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(Boolean(id));
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    invoiceNumber: "",
    invoiceDate: today,
    dueDate: today,
    currency: "INR",

    businessDetails: {
      name: "",
      email: "",
      phone: "",
      address: "",
      taxId: "",
    },

    clientDetails: {
      name: "",
      email: "",
      phone: "",
      address: "",
    },

    items: [emptyItem()],

    discountType: "percentage",
    discountValue: 0,
    shipping: 0,
    amountPaid: 0,
    notes: "",
    terms: "",
  });

  // Load saved business profile and existing invoice if editing.
  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setError("");

        const profileData = await apiRequest(
          `${API_URL}/api/profile`
        );

        if (!active) return;

        const profile = profileData.profile || {};
        const business = profile.business || {};

        setFormData((previous) => ({
          ...previous,
          businessDetails: {
            name: business.name || "",
            email: business.email || profile.email || "",
            phone: business.phone || "",
            address: business.address || "",
            taxId: business.taxId || "",
          },
        }));

        if (id) {
          const invoiceData = await apiRequest(
            `${API_URL}/api/invoices/${id}`
          );

          if (!active) return;

          const invoice = invoiceData.invoice;

          if (!invoice) {
            throw new Error("Invoice not found.");
          }

          setFormData({
            invoiceNumber: invoice.invoiceNumber || "",
            invoiceDate: formatDate(invoice.invoiceDate),
            dueDate: formatDate(invoice.dueDate),
            currency: invoice.currency || "INR",

            businessDetails: {
              name: invoice.businessDetails?.name || business.name || "",
              email: invoice.businessDetails?.email || business.email || "",
              phone: invoice.businessDetails?.phone || business.phone || "",
              address: invoice.businessDetails?.address || business.address || "",
              taxId: invoice.businessDetails?.taxId || business.taxId || "",
            },

            clientDetails: {
              name: invoice.clientDetails?.name || "",
              email: invoice.clientDetails?.email || "",
              phone: invoice.clientDetails?.phone || "",
              address: invoice.clientDetails?.address || "",
            },

            items:
              invoice.items?.length > 0
                ? invoice.items.map((item) => ({
                    description: item.description || "",
                    quantity: item.quantity ?? 1,
                    unitPrice: item.unitPrice ?? 0,
                    taxPercent: item.taxPercent ?? 0,
                  }))
                : [emptyItem()],

            discountType: invoice.discountType || "percentage",
            discountValue: invoice.discountValue ?? 0,
            shipping: invoice.shipping ?? 0,
            amountPaid: invoice.amountPaid ?? 0,
            notes: invoice.notes || "",
            terms: invoice.terms || "",
          });
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load invoice details.");
        }
      } finally {
        if (active) {
          setFetching(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [id]);

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateNestedField = (section, field, value) => {
    setFormData((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));
  };

  const updateItem = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  };

  const addItem = () => {
    setFormData((previous) => ({
      ...previous,
      items: [...previous.items, emptyItem()],
    }));
  };

  const removeItem = (index) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  // Match the backend invoice service's per-line rounding.
  const totals = useMemo(() => {
    const calculatedItems = formData.items.map(calculateItemAmounts);

    const subtotal = roundMoney(
      calculatedItems.reduce(
        (sum, item) => sum + item.lineSubtotal,
        0
      )
    );

    const tax = roundMoney(
      calculatedItems.reduce(
        (sum, item) => sum + item.lineTax,
        0
      )
    );

    const discountValue = Math.max(
      0,
      Number(formData.discountValue || 0)
    );

    const discountAmount =
      formData.discountType === "percentage"
        ? roundMoney(
            (subtotal * Math.min(discountValue, 100)) / 100
          )
        : roundMoney(Math.min(discountValue, subtotal));

    const shipping = Math.max(0, Number(formData.shipping || 0));

    const total = roundMoney(
      Math.max(0, subtotal - discountAmount + tax + shipping)
    );

    return {
      subtotal,
      tax,
      discountAmount,
      shipping,
      total,
      balanceDue: roundMoney(
        Math.max(0, total - Number(formData.amountPaid || 0))
      ),
    };
  }, [formData]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      if (!formData.items.length) {
        throw new Error("Add at least one invoice item.");
      }

      const hasInvalidItem = formData.items.some((item) => {
        const quantity = Number(item.quantity);
        const unitPrice = Number(item.unitPrice);
        const taxPercent = Number(item.taxPercent);

        return (
          !item.description.trim() ||
          !Number.isFinite(quantity) ||
          quantity <= 0 ||
          !Number.isFinite(unitPrice) ||
          unitPrice < 0 ||
          !Number.isFinite(taxPercent) ||
          taxPercent < 0 ||
          taxPercent > 100
        );
      });

      if (hasInvalidItem) {
        throw new Error(
          "Each item needs a description, positive quantity, valid price, and tax between 0% and 100%."
        );
      }

      const discountValue = Number(formData.discountValue);
      const shipping = Number(formData.shipping);
      const amountPaid = Number(formData.amountPaid);

      if (
        !Number.isFinite(discountValue) ||
        discountValue < 0 ||
        (formData.discountType === "percentage" && discountValue > 100)
      ) {
        throw new Error("Enter a valid discount amount or percentage.");
      }

      if (!Number.isFinite(shipping) || shipping < 0) {
        throw new Error("Shipping must be a valid non-negative amount.");
      }

      if (!Number.isFinite(amountPaid) || amountPaid < 0) {
        throw new Error("Amount paid must be a valid non-negative amount.");
      }

      if (amountPaid > totals.total) {
        throw new Error("Amount paid cannot exceed the invoice total.");
      }

      const payload = {
        ...formData,
        items: formData.items.map((item) => ({
          ...item,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          taxPercent: Number(item.taxPercent),
        })),
        discountValue,
        shipping,
        amountPaid,
      };

      const invoiceData = await apiRequest(
        isEditMode
          ? `${API_URL}/api/invoices/${id}`
          : `${API_URL}/api/invoices`,
        {
          method: isEditMode ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );

      const invoiceId = invoiceData.invoice?._id;

      if (!invoiceId) {
        throw new Error("Invoice was saved, but its ID was not returned.");
      }

      // Generate AI content separately from invoice creation.
      if (!isEditMode) {
        try {
          await apiRequest(
            `${API_URL}/api/ai/generate/${invoiceId}`,
            { method: "POST" }
          );
        } catch (aiError) {
          console.error("AI generation failed:", aiError);
        }
      }

      navigate(`/invoice-preview/${invoiceId}`);
    } catch (err) {
      setError(err.message || "Unable to save invoice.");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="create-invoice-page">
        <div className="invoice-container">
          <h2>Loading invoice...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="create-invoice-page">
      <header className="invoice-header">
        <button
          type="button"
          className="back-button"
          onClick={() =>
            navigate(
              isEditMode ? `/invoice-preview/${id}` : "/dashboard"
            )
          }
        >
          ← {isEditMode ? "Invoice" : "Dashboard"}
        </button>

        <div className="header-title">
          <span className="header-icon">$</span>
          <span>AI Invoice</span>
        </div>
      </header>

      <main className="invoice-container">
        <div className="invoice-heading">
          <span className="invoice-badge">
            {isEditMode ? "Edit invoice" : "AI-powered invoicing"}
          </span>

          <h1>{isEditMode ? "Edit your invoice" : "Create a new invoice"}</h1>

          <p>
            Add your business details, client information and invoice items.
            Your totals will update automatically.
          </p>
        </div>

        <form className="invoice-form" onSubmit={handleSubmit}>
          {/* Business Details */}
          <section className="form-section">
            <h2>Bill From</h2>

            <div className="form-grid">
              {[
                ["name", "Business Name"],
                ["email", "Business Email"],
                ["phone", "Phone Number"],
                ["taxId", "GSTIN / Tax ID"],
              ].map(([field, label]) => (
                <div className="form-group" key={field}>
                  <label htmlFor={`business-${field}`}>{label}</label>
                  <input
                    id={`business-${field}`}
                    type="text"
                    value={formData.businessDetails[field]}
                    onChange={(event) =>
                      updateNestedField("businessDetails", field, event.target.value)
                    }
                    required={field === "name"}
                  />
                </div>
              ))}

              <div className="form-group full-width">
                <label htmlFor="business-address">Business Address</label>
                <textarea
                  id="business-address"
                  rows="2"
                  value={formData.businessDetails.address}
                  onChange={(event) =>
                    updateNestedField("businessDetails", "address", event.target.value)
                  }
                />
              </div>
            </div>
          </section>

          {/* Client Details */}
          <section className="form-section">
            <h2>Bill To</h2>

            <div className="form-grid">
              {[
                ["name", "Client Name"],
                ["email", "Client Email"],
                ["phone", "Client Phone"],
              ].map(([field, label]) => (
                <div className="form-group" key={field}>
                  <label htmlFor={`client-${field}`}>{label}</label>
                  <input
                    id={`client-${field}`}
                    type={field === "email" ? "email" : "text"}
                    value={formData.clientDetails[field]}
                    onChange={(event) =>
                      updateNestedField("clientDetails", field, event.target.value)
                    }
                    required={field === "name" || field === "email"}
                  />
                </div>
              ))}

              <div className="form-group full-width">
                <label htmlFor="client-address">Client Address</label>
                <textarea
                  id="client-address"
                  rows="2"
                  value={formData.clientDetails.address}
                  onChange={(event) =>
                    updateNestedField("clientDetails", "address", event.target.value)
                  }
                />
              </div>
            </div>
          </section>

          {/* Invoice Details */}
          <section className="form-section">
            <h2>Invoice Details</h2>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="invoice-number">Invoice Number</label>
                <input
                  id="invoice-number"
                  value={formData.invoiceNumber}
                  onChange={(event) =>
                    updateField("invoiceNumber", event.target.value)
                  }
                  placeholder="INV-001"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="currency">Currency</label>
                <select
                  id="currency"
                  value={formData.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                >
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="invoice-date">Invoice Date</label>
                <input
                  id="invoice-date"
                  type="date"
                  value={formData.invoiceDate}
                  onChange={(event) =>
                    updateField("invoiceDate", event.target.value)
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="due-date">Due Date</label>
                <input
                  id="due-date"
                  type="date"
                  min={formData.invoiceDate}
                  value={formData.dueDate}
                  onChange={(event) =>
                    updateField("dueDate", event.target.value)
                  }
                  required
                />
              </div>
            </div>
          </section>

          {/* Multiple Items */}
          <section className="form-section">
            <h2>Invoice Items</h2>

            {formData.items.map((item, index) => (
              <div className="invoice-item-row" key={index}>
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label>Item Description</label>
                    <input
                      value={item.description}
                      onChange={(event) =>
                        updateItem(index, "description", event.target.value)
                      }
                      placeholder="Website development"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Quantity</label>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={item.quantity}
                      onChange={(event) =>
                        updateItem(index, "quantity", event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Unit Price</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(event) =>
                        updateItem(index, "unitPrice", event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>GST / Tax (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={item.taxPercent}
                      onChange={(event) =>
                        updateItem(index, "taxPercent", event.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Line Total</label>
                    <input
                      value={formatMoney(
                        calculateItemAmounts(item).lineTotal
                      )}
                      readOnly
                    />
                  </div>
                </div>

                {formData.items.length > 1 && (
                  <button
                    type="button"
                    className="remove-item-button"
                    onClick={() => removeItem(index)}
                  >
                    Remove Item
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              className="add-item-button"
              onClick={addItem}
            >
              + Add Another Item
            </button>
          </section>

          {/* Discount and Shipping */}
          <section className="form-section">
            <h2>Additional Charges</h2>

            <div className="form-grid">
              <div className="form-group">
                <label>Discount Type</label>
                <select
                  value={formData.discountType}
                  onChange={(event) =>
                    updateField("discountType", event.target.value)
                  }
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
              </div>

              <div className="form-group">
                <label>Discount Value</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.discountValue}
                  onChange={(event) =>
                    updateField("discountValue", event.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label>Shipping</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.shipping}
                  onChange={(event) =>
                    updateField("shipping", event.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label>Amount Already Paid</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  max={totals.total}
                  value={formData.amountPaid}
                  onChange={(event) =>
                    updateField("amountPaid", event.target.value)
                  }
                />
              </div>
            </div>
          </section>

          {/* Notes */}
          <section className="form-section">
            <h2>Notes and Terms</h2>

            <div className="form-group full-width">
              <label>Notes</label>
              <textarea
                rows="3"
                value={formData.notes}
                onChange={(event) => updateField("notes", event.target.value)}
                placeholder="Thank you for your business."
              />
            </div>

            <div className="form-group full-width">
              <label>Terms and Conditions</label>
              <textarea
                rows="3"
                value={formData.terms}
                onChange={(event) => updateField("terms", event.target.value)}
                placeholder="Payment is due within 15 days."
              />
            </div>
          </section>

          {/* Totals */}
          <section className="invoice-calculation-preview">
            <div>
              <span>Subtotal</span>
              <strong>{formData.currency} {formatMoney(totals.subtotal)}</strong>
            </div>

            <div>
              <span>Tax</span>
              <strong>{formData.currency} {formatMoney(totals.tax)}</strong>
            </div>

            <div>
              <span>Discount</span>
              <strong>-{formData.currency} {formatMoney(totals.discountAmount)}</strong>
            </div>

            <div>
              <span>Shipping</span>
              <strong>{formData.currency} {formatMoney(totals.shipping)}</strong>
            </div>

            <div className="calculation-total">
              <span>Total</span>
              <strong>{formData.currency} {formatMoney(totals.total)}</strong>
            </div>

            <div>
              <span>Balance Due</span>
              <strong>{formData.currency} {formatMoney(totals.balanceDue)}</strong>
            </div>
          </section>

          {error && (
            <div className="dashboard-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="generate-button"
            disabled={loading}
          >
            {loading
              ? "Saving Invoice..."
              : isEditMode
                ? "Update Invoice →"
                : "Create Invoice with AI →"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default CreateInvoice;
