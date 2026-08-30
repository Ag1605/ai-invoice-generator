import { Link } from "react-router-dom";
import Header from "../components/Header";
import { useTheme } from "../context/useTheme";

import heroImage from "../assets/hero.png";

function Home() {

  // Get current theme
  const { theme } = useTheme();

  // Check dark mode
  const isDark = theme === "dark";


  return (
    <div
      className={`home-page ${
        isDark ? "dark-theme" : "light-theme"
      }`}
    >

      {/* ==========================================
          HEADER
      ========================================== */}

      <Header />


      {/* ==========================================
          HERO SECTION
      ========================================== */}

      <section className="hero">

        {/* Background image */}
        <div
          className="hero-background"
          style={{
            backgroundImage: `url(${heroImage})`,
          }}
        ></div>


        {/* Overlay */}
        <div className="hero-overlay"></div>


        {/* Hero content */}
        <div className="hero-container">

          <div className="hero-content">

            {/* Badge */}
            <div className="hero-badge">

              <span className="badge-dot"></span>

              Smart invoicing for modern businesses

            </div>


            {/* Heading */}
            <h1>

              Create invoices.

              <br />

              <span>
                Get paid faster.
              </span>

            </h1>


            {/* Description */}
            <p className="hero-description">

              Create professional invoices,
              manage payments, and get
              AI-powered insights — all from
              one simple platform.

            </p>


            {/* Buttons */}
            <div className="hero-buttons">

              <Link
                to="/dashboard"
                className="primary-button"
              >
                Go to Dashboard →
              </Link>


              <Link
                to="/create-invoice"
                className="secondary-button"
              >
                Create Invoice
              </Link>

            </div>


            {/* Stats */}
            <div className="hero-stats">

              <div className="stat">

                <strong>
                  10K+
                </strong>

                <span>
                  Invoices created
                </span>

              </div>


              <div className="stat">

                <strong>
                  98%
                </strong>

                <span>
                  On-time payments
                </span>

              </div>


              <div className="stat">

                <strong>
                  4.9/5
                </strong>

                <span>
                  User rating
                </span>

              </div>

            </div>

          </div>

        </div>


        {/* Scroll indicator */}
        <div className="scroll-indicator">
          SCROLL TO EXPLORE
        </div>

      </section>


      {/* ==========================================
          FEATURES SECTION
      ========================================== */}

      <section
        id="features"
        className="features-section"
      >

        <div className="section-container">

          <div className="section-heading">

            <div className="section-label">
              FEATURES
            </div>


            <h2>

              Everything you need

              <br />

              to get paid.

            </h2>


            <p className="section-description">

              From creating invoices to
              understanding your business,
              everything is designed to make
              your workflow simpler.

            </p>

          </div>


          {/* Feature cards */}
          <div className="feature-grid">


            {/* Feature 1 */}
            <div className="feature-card">

              <div className="feature-icon">
                ✨
              </div>

              <h3>
                Professional Invoices
              </h3>

              <p>

                Create clean and professional
                invoices in seconds. Add clients,
                products, taxes, and payment
                details with ease.

              </p>

            </div>


            {/* Feature 2 */}
            <div className="feature-card">

              <div className="feature-icon">
                ⚡
              </div>

              <h3>
                Fast & Simple
              </h3>

              <p>

                Spend less time managing
                paperwork and more time
                focusing on your business.

              </p>

            </div>


            {/* Feature 3 */}
            <div className="feature-card">

              <div className="feature-icon">
                🤖
              </div>

              <h3>
                AI Insights
              </h3>

              <p>

                Get intelligent insights about
                your invoices, payments, and
                business performance.

              </p>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          HOW IT WORKS SECTION
      ========================================== */}

      <section
        id="how-it-works"
        className="workflow-section"
      >

        <div className="section-container">

          <div className="section-heading center">

            <div className="section-label">
              HOW IT WORKS
            </div>


            <h2>

              Simple from start

              <br />

              to payment.

            </h2>


            <p className="section-description">

              Create an invoice, send it to your
              client, and track everything from
              one dashboard.

            </p>

          </div>


          {/* Workflow */}
          <div className="workflow-grid">


            {/* Step 1 */}
            <div className="workflow-step">

              <div className="step-number">
                1
              </div>

              <h3>
                Create
              </h3>

              <p>
                Enter your client and invoice details.
              </p>

            </div>


            {/* Step 2 */}
            <div className="workflow-step">

              <div className="step-number">
                2
              </div>

              <h3>
                Send
              </h3>

              <p>
                Generate a professional invoice and send it.
              </p>

            </div>


            {/* Step 3 */}
            <div className="workflow-step">

              <div className="step-number">
                3
              </div>

              <h3>
                Get Paid
              </h3>

              <p>
                Track payments and stay on top of your business.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          FAQ SECTION
      ========================================== */}

      <section
        id="faq"
        className="faq-section"
      >

        <div className="faq-container">

          <div className="section-heading center">

            <div className="section-label">
              FAQ
            </div>


            <h2>

              Frequently asked

              <br />

              questions.

            </h2>

          </div>


          <div className="faq-list">


            {/* FAQ 1 */}
            <details>

              <summary>

                What is this platform?

                <span>+</span>

              </summary>


              <p>

                It is a simple invoicing platform
                that helps businesses create and
                manage professional invoices.

              </p>

            </details>


            {/* FAQ 2 */}
            <details>

              <summary>

                Can I create multiple invoices?

                <span>+</span>

              </summary>


              <p>

                Yes. You can create and manage
                multiple invoices from your dashboard.

              </p>

            </details>


            {/* FAQ 3 */}
            <details>

              <summary>

                Can I track payments?

                <span>+</span>

              </summary>


              <p>

                Yes. Your dashboard can show
                invoice statuses such as paid,
                pending, and overdue.

              </p>

            </details>


            {/* FAQ 4 */}
            <details>

              <summary>

                Does dark mode work across the website?

                <span>+</span>

              </summary>


              <p>

                Yes. The selected theme is stored
                in localStorage and can be shared
                across pages using ThemeContext.

              </p>

            </details>

          </div>

        </div>

      </section>


      {/* ==========================================
          FOOTER
      ========================================== */}

      <footer className="footer">

        <div className="footer-container">

          <p>
            © 2026 InvoiceAI. All rights reserved.
          </p>

          <p>
            Built for modern businesses.
          </p>

        </div>

      </footer>

    </div>
  );
}


export default Home;