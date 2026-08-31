
import { useEffect, useState } from "react";
const API_URL = import.meta.env.VITE_API_URL;
import { Link } from "react-router-dom";
import { useAuth, UserButton } from "@clerk/clerk-react";

import "./Dashboard.css";


function Dashboard() {

  const { getToken } = useAuth();

  const [invoices, setInvoices] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");


  // ==========================================
  // FETCH USER'S INVOICES
  // ==========================================

  useEffect(() => {

    const fetchInvoices = async () => {

      try {

        setLoading(true);

        setError("");


        const token = await getToken();


        const response = await fetch(
          `${API_URL}/api/invoices`,
          {
            method: "GET",

            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );


        const data = await response.json();


        console.log(
          "Invoices response:",
          data
        );


        if (response.ok && data.success) {

          setInvoices(data.invoices);

        } else {

          setError(
            data.message ||
            "Failed to load invoices."
          );

        }

      } catch (error) {

        console.error(
          "Error fetching invoices:",
          error
        );


        setError(
          "Cannot connect to backend."
        );

      } finally {

        setLoading(false);

      }

    };


    fetchInvoices();

  }, [getToken]);


  // ==========================================
  // STATISTICS
  // ==========================================

  const paidInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "Paid"
  );


  const pendingInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "Pending"
  );


  const overdueInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "Overdue"
  );


  const totalRevenue = paidInvoices.reduce(
    (total, invoice) => {

      return (
        total +
        Number(invoice.total || 0)
      );

    },
    0
  );

  const totalBilled = invoices.reduce(
    (total, invoice) =>
      total + Number(invoice.total || 0),
    0
  );

  const outstandingRevenue =
    pendingInvoices.reduce(
      (total, invoice) =>
        total + Number(invoice.total || 0),
      0
    ) +
    overdueInvoices.reduce(
      (total, invoice) =>
        total + Number(invoice.total || 0),
      0
    );

  const averageInvoice =
    invoices.length > 0
      ? totalBilled / invoices.length
      : 0;

  const collectionRate =
    totalBilled > 0
      ? (totalRevenue / totalBilled) * 100
      : 0;

  const currentYear = new Date().getFullYear();

  const monthlyRevenue = Array.from(
    { length: 12 },
    (_, month) => {
      const value = paidInvoices
        .filter((invoice) => {
          const date = new Date(invoice.invoiceDate);
          return (
            !Number.isNaN(date.getTime()) &&
            date.getFullYear() === currentYear &&
            date.getMonth() === month
          );
        })
        .reduce(
          (sum, invoice) =>
            sum + Number(invoice.total || 0),
          0
        );

      return value;
    }
  );

  const maxMonthlyRevenue =
    Math.max(...monthlyRevenue, 1);


  // ==========================================
  // FILTER + SEARCH
  // ==========================================

  const filteredInvoices = invoices.filter(
    (invoice) => {

      const search =
        searchTerm
          .toLowerCase()
          .trim();


      // ==========================================
      // SEARCH MATCH
      // ==========================================

      const matchesSearch =

        !search ||

        invoice.clientName
          ?.toLowerCase()
          .includes(search)

        ||

        invoice.businessName
          ?.toLowerCase()
          .includes(search)

        ||

        invoice.invoiceNumber
          ?.toLowerCase()
          .includes(search);


      // ==========================================
      // STATUS MATCH
      // ==========================================

      const matchesStatus =

        statusFilter === "All" ||

        invoice.status === statusFilter;


      return (
        matchesSearch &&
        matchesStatus
      );

    }
  );


  // ==========================================
  // RENDER
  // ==========================================

  return (

    <div className="dashboard-page">


      {/* ==========================================
          HEADER
      ========================================== */}

      <header className="dashboard-header">


        <Link
          to="/"
          className="dashboard-logo"
        >

          <span className="dashboard-logo-icon">
            $
          </span>

          <span>
            AI Invoice
          </span>

        </Link>


        <div className="dashboard-header-right">

          <Link
            to="/create-invoice"
            className="create-invoice-button"
          >

            + Create Invoice

          </Link>


          <UserButton />

        </div>

      </header>


      {/* ==========================================
          MAIN
      ========================================== */}

      <main className="dashboard-main">


        {/* ==========================================
            WELCOME
        ========================================== */}

        <div className="dashboard-welcome">


          <div>

            <span className="dashboard-badge">
              Dashboard
            </span>


            <h1>
              Your Invoices
            </h1>


            <p>
              Create, manage and view your invoices.
            </p>

          </div>


          <div className="invoice-count">

            <span>
              Total Invoices
            </span>


            <strong>
              {invoices.length}
            </strong>

          </div>

        </div>


        {/* ==========================================
            STATISTICS
        ========================================== */}

        {!loading && !error && (

          <div className="dashboard-stats">


            {/* TOTAL */}

            <div className="stat-card">

              <div className="stat-card-icon">
                #
              </div>


              <div>

                <span>
                  Total Invoices
                </span>


                <strong>
                  {invoices.length}
                </strong>

              </div>

            </div>


            {/* PAID */}

            <div className="stat-card">

              <div className="stat-card-icon paid-icon">
                ✓
              </div>


              <div>

                <span>
                  Paid
                </span>


                <strong>
                  {paidInvoices.length}
                </strong>

              </div>

            </div>


            {/* PENDING */}

            <div className="stat-card">

              <div className="stat-card-icon pending-icon">
                !
              </div>


              <div>

                <span>
                  Pending
                </span>


                <strong>
                  {pendingInvoices.length}
                </strong>

              </div>

            </div>


            {/* OVERDUE */}

            <div className="stat-card">

              <div className="stat-card-icon overdue-icon">
                !
              </div>


              <div>

                <span>
                  Overdue
                </span>


                <strong>
                  {overdueInvoices.length}
                </strong>

              </div>

            </div>


            {/* REVENUE */}

            <div className="stat-card">

              <div className="stat-card-icon revenue-icon">
                ₹
              </div>


              <div>

                <span>
                  Paid Revenue
                </span>


                <strong>

                  ₹
                  {totalRevenue.toLocaleString(
                    "en-IN"
                  )}

                </strong>

              </div>

            </div>

          </div>

        )}


        {/* ==========================================
            INVOICE HISTORY
        ========================================== */}

        <section className="invoice-history">


          {/* ==========================================
              HISTORY HEADER
          ========================================== */}

          <div className="history-header">


            <h2>
              Invoice History
            </h2>


            {/* SEARCH */}

            <input
              type="text"
              className="invoice-search"
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />


            <span>

              {filteredInvoices.length}{" "}

              {filteredInvoices.length === 1
                ? "invoice"
                : "invoices"}

            </span>

          </div>


          {/* ==========================================
              STATUS FILTERS
          ========================================== */}

          {!loading &&
            !error &&
            invoices.length > 0 && (

              <div className="invoice-filters">


                {/* ALL */}

                <button
                  type="button"
                  className={
                    statusFilter === "All"
                      ? "filter-button active"
                      : "filter-button"
                  }
                  onClick={() =>
                    setStatusFilter("All")
                  }
                >

                  All ({invoices.length})

                </button>


                {/* PENDING */}

                <button
                  type="button"
                  className={
                    statusFilter === "Pending"
                      ? "filter-button active pending-filter"
                      : "filter-button"
                  }
                  onClick={() =>
                    setStatusFilter("Pending")
                  }
                >

                  Pending ({pendingInvoices.length})

                </button>


                {/* PAID */}

                <button
                  type="button"
                  className={
                    statusFilter === "Paid"
                      ? "filter-button active paid-filter"
                      : "filter-button"
                  }
                  onClick={() =>
                    setStatusFilter("Paid")
                  }
                >

                  Paid ({paidInvoices.length})

                </button>


                {/* OVERDUE */}

                <button
                  type="button"
                  className={
                    statusFilter === "Overdue"
                      ? "filter-button active overdue-filter"
                      : "filter-button"
                  }
                  onClick={() =>
                    setStatusFilter("Overdue")
                  }
                >

                  Overdue ({overdueInvoices.length})

                </button>

              </div>

            )}


          {/* ==========================================
              LOADING
          ========================================== */}

          {loading && (

            <div className="dashboard-message">

              Loading invoices...

            </div>

          )}


          {/* ==========================================
              ERROR
          ========================================== */}

          {!loading && error && (

            <div className="dashboard-error">

              {error}

            </div>

          )}


          {/* ==========================================
              NO INVOICES
          ========================================== */}

          {!loading &&
            !error &&
            invoices.length === 0 && (

              <div className="dashboard-empty">


                <div className="empty-icon">
                  $
                </div>


                <h2>
                  No invoices yet
                </h2>


                <p>
                  Create your first invoice to get started.
                </p>


                <Link
                  to="/create-invoice"
                  className="create-invoice-button"
                >

                  + Create Invoice

                </Link>

              </div>

            )}


          {/* ==========================================
              NO SEARCH/FILTER RESULTS
          ========================================== */}

          {!loading &&
            !error &&
            invoices.length > 0 &&
            filteredInvoices.length === 0 && (

              <div className="dashboard-message">


                <h3>
                  No invoices found
                </h3>


                <p>
                  Try changing your search or status filter.
                </p>

              </div>

            )}


          {/* ==========================================
              INVOICE LIST
          ========================================== */}

          {!loading &&
            !error &&
            filteredInvoices.length > 0 && (

              <div className="invoice-list">


                {filteredInvoices.map(
                  (invoice) => (

                    <div
                      className="invoice-card"
                      key={invoice._id}
                    >


                      {/* DETAILS */}

                      <div className="invoice-card-left">


                        <div className="invoice-card-icon">
                          $
                        </div>


                        <div>

                          <h3>
                            {invoice.businessName}
                          </h3>


                          <p>
                            {invoice.clientName}
                          </p>


                          <span>
                            {invoice.invoiceNumber}
                          </span>

                        </div>

                      </div>


                      {/* DATE */}

                      <div className="invoice-card-date">

                        <span>
                          Invoice Date
                        </span>


                        <strong>
                          {invoice.invoiceDate}
                        </strong>

                      </div>


                      {/* TOTAL */}

                      <div className="invoice-card-right">


                        <strong>

                          ₹
                          {Number(
                            invoice.total || 0
                          ).toLocaleString(
                            "en-IN"
                          )}

                        </strong>


                        {/* STATUS */}

                        <span
                          className={
                            invoice.status === "Paid"
                              ? "dashboard-status status-paid"
                              : invoice.status === "Overdue"
                              ? "dashboard-status status-overdue"
                              : "dashboard-status status-pending"
                          }
                        >

                          {invoice.status || "Pending"}

                        </span>


                        {/* VIEW */}

                        <Link
                          to={`/invoice-preview/${invoice._id}`}
                        >

                          View Invoice →

                        </Link>

                      </div>

                    </div>

                  )
                )}

              </div>

            )}

        </section>

      </main>

    </div>

  );

}


export default Dashboard;