
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const getCsrfToken = () => {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  return cookie
    ? decodeURIComponent(cookie.substring("csrfToken=".length))
    : "";
};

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
    throw new Error(data.message || "The request could not be completed.");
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

const formatMoney = (amount, currency = "INR") => {
  const value = Number(amount || 0);

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
  } catch {
    return `₹${Number.isFinite(value) ? value.toFixed(2) : "0.00"}`;
  }
};

function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loggingOut, setLoggingOut] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch the logged-in user's invoices.
  useEffect(() => {
    const controller = new AbortController();

    const loadInvoices = async () => {
      try {
        const data = await apiRequest("/api/invoices", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Fetch invoices error:", err);

        if (!controller.signal.aborted) {
          setError(err.message || "Failed to load invoices.");
          setInvoices([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadInvoices();

    return () => controller.abort();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setReloadKey((previous) => previous + 1);
  };

  // Logout through the V2 cookie-authenticated backend.
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const csrfToken = getCsrfToken();

      if (!csrfToken) {
        throw new Error(
          "CSRF token is missing. Please refresh the page and try again."
        );
      }

      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Logout failed.");
      }

      logout();
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      setError(err.message || "Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const statistics = useMemo(() => {
    const paidInvoices = invoices.filter(
      (invoice) => getEffectiveInvoiceStatus(invoice) === "Paid"
    );

    const pendingInvoices = invoices.filter(
      (invoice) => getEffectiveInvoiceStatus(invoice) === "Pending"
    );

    const overdueInvoices = invoices.filter(
      (invoice) => getEffectiveInvoiceStatus(invoice) === "Overdue"
    );

    const totalRevenue = paidInvoices.reduce(
      (total, invoice) => total + Number(invoice.total || 0),
      0
    );

    return {
      paidInvoices,
      pendingInvoices,
      overdueInvoices,
      totalRevenue,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return invoices.filter((invoice) => {
      const clientName = (
        invoice.clientDetails?.name || ""
      ).toLowerCase();

      const clientEmail = (
        invoice.clientDetails?.email || ""
      ).toLowerCase();

      const businessName = (
        invoice.businessDetails?.name || ""
      ).toLowerCase();

      const invoiceNumber = (
        invoice.invoiceNumber || ""
      ).toLowerCase();

      const matchesSearch =
        !search ||
        clientName.includes(search) ||
        clientEmail.includes(search) ||
        businessName.includes(search) ||
        invoiceNumber.includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        getEffectiveInvoiceStatus(invoice) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchTerm, statusFilter]);

  return (
    <div className="dashboard-page">
      {/* Full-width dashboard header */}
      <header className="dashboard-header">
        <Link to="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">I</span>
          <span>InvoiceAI</span>
        </Link>

        <nav className="dashboard-header-right" aria-label="Dashboard actions">
          <Link
            to="/create-invoice"
            className="create-invoice-button"
          >
            + Create Invoice
          </Link>

          <Link
            to="/create-invoice/ai"
            className="create-with-ai-button"
          >
            ✨ Create with AI
          </Link>

          <Link
            to="/profile"
            className="profile-header-button"
          >
            Business Profile
          </Link>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </nav>
      </header>

      <main className="dashboard-main">
        {/* Welcome */}
        <section className="dashboard-welcome">
          <div>
            <span className="dashboard-badge">Dashboard</span>
            <h1>Your Invoices</h1>
            <p>Create, manage and view your invoices.</p>
          </div>

          <div className="invoice-count">
            <span>Total Invoices</span>
            <strong>{invoices.length}</strong>
          </div>
        </section>

        {/* Statistics */}
        {!loading && !error && (
          <section className="dashboard-stats">
            <div className="stat-card">
              <div className="stat-card-icon">#</div>
              <div>
                <span>Total Invoices</span>
                <strong>{invoices.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon paid-icon">✓</div>
              <div>
                <span>Paid</span>
                <strong>{statistics.paidInvoices.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon pending-icon">!</div>
              <div>
                <span>Pending</span>
                <strong>{statistics.pendingInvoices.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon overdue-icon">!</div>
              <div>
                <span>Overdue</span>
                <strong>{statistics.overdueInvoices.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon revenue-icon">₹</div>
              <div>
                <span>Paid Revenue</span>
                <strong>{formatMoney(statistics.totalRevenue)}</strong>
              </div>
            </div>
          </section>
        )}

        {/* Invoice history */}
        <section className="invoice-history">
          <div className="history-header">
            <h2>Invoice History</h2>

            <input
              type="text"
              className="invoice-search"
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search invoices"
            />

            <span>
              {filteredInvoices.length}{" "}
              {filteredInvoices.length === 1 ? "invoice" : "invoices"}
            </span>
          </div>

          {/* Filters */}
          {!loading && !error && invoices.length > 0 && (
            <div className="invoice-filters">
              <button
                type="button"
                className={
                  statusFilter === "All"
                    ? "filter-button active"
                    : "filter-button"
                }
                onClick={() => setStatusFilter("All")}
              >
                All ({invoices.length})
              </button>

              <button
                type="button"
                className={
                  statusFilter === "Pending"
                    ? "filter-button active pending-filter"
                    : "filter-button"
                }
                onClick={() => setStatusFilter("Pending")}
              >
                Pending ({statistics.pendingInvoices.length})
              </button>

              <button
                type="button"
                className={
                  statusFilter === "Paid"
                    ? "filter-button active paid-filter"
                    : "filter-button"
                }
                onClick={() => setStatusFilter("Paid")}
              >
                Paid ({statistics.paidInvoices.length})
              </button>

              <button
                type="button"
                className={
                  statusFilter === "Overdue"
                    ? "filter-button active overdue-filter"
                    : "filter-button"
                }
                onClick={() => setStatusFilter("Overdue")}
              >
                Overdue ({statistics.overdueInvoices.length})
              </button>
            </div>
          )}

          {loading && (
            <div className="dashboard-message">
              Loading invoices...
            </div>
          )}

          {!loading && error && (
            <div className="dashboard-error">
              <p>{error}</p>
              <button type="button" onClick={handleRetry}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && invoices.length === 0 && (
            <div className="dashboard-empty">
              <div className="empty-icon">₹</div>
              <h2>No invoices yet</h2>
              <p>Create your first invoice to get started.</p>

              <Link
                to="/create-invoice"
                className="create-invoice-button"
              >
                + Create Invoice
              </Link>
            </div>
          )}

          {!loading &&
            !error &&
            invoices.length > 0 &&
            filteredInvoices.length === 0 && (
              <div className="dashboard-message">
                <h3>No invoices found</h3>
                <p>Try changing your search or status filter.</p>
              </div>
            )}

          {!loading && !error && filteredInvoices.length > 0 && (
            <div className="invoice-list">
              {filteredInvoices.map((invoice) => {
                const businessName =
                  invoice.businessDetails?.name || "Your Business";

                const clientName =
                  invoice.clientDetails?.name || "Unknown Client";

                const status = getEffectiveInvoiceStatus(invoice);

                const statusClass =
                  status === "Paid"
                    ? "dashboard-status status-paid"
                    : status === "Overdue"
                      ? "dashboard-status status-overdue"
                      : "dashboard-status status-pending";

                return (
                  <article className="invoice-card" key={invoice._id}>
                    <div className="invoice-card-left">
                      <div className="invoice-card-icon">₹</div>

                      <div>
                        <h3>{businessName}</h3>
                        <p>{clientName}</p>
                        <span>{invoice.invoiceNumber}</span>
                      </div>
                    </div>

                    <div className="invoice-card-date">
                      <span>Invoice Date</span>
                      <strong>{formatDate(invoice.invoiceDate)}</strong>
                    </div>

                    <div className="invoice-card-right">
                      <strong>
                        {formatMoney(
                          invoice.total,
                          invoice.currency || "INR"
                        )}
                      </strong>

                      <span className={statusClass}>{status}</span>

                      <Link to={`/invoice-preview/${invoice._id}`}>
                        View Invoice →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
