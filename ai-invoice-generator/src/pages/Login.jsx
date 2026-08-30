import { SignIn } from "@clerk/clerk-react";
import "./Login.css";

function Login() {
  return (
    <div className="login-page">

      {/* ==========================================
          LEFT SIDE - BRANDING
      ========================================== */}

      <div className="login-brand">

        <div className="login-logo">

          <span className="login-logo-box">
            $
          </span>

          <span>
            AI Invoice
          </span>

        </div>


        <div className="login-brand-content">

          <span className="login-badge">
            AI-powered invoicing
          </span>

          <h1>
            Invoicing made
            <br />
            <span>effortless.</span>
          </h1>

          <p>
            Create professional invoices, manage your clients,
            and get intelligent financial insights with AI.
          </p>

        </div>


        <div className="login-footer">
          © 2026 AI Invoice Generator
        </div>

      </div>


      {/* ==========================================
          RIGHT SIDE - CLERK LOGIN
      ========================================== */}

      <div className="login-form-container">

        <div className="login-form-content">

          <div className="mobile-login-logo">

            <span className="login-logo-box">
              $
            </span>

            <span>
              AI Invoice
            </span>

          </div>


          <SignIn
            routing="path"
            path="/login"
            signUpUrl="/signup"
            appearance={{
              elements: {

                rootBox: {
                  width: "100%",
                },

                card: {
                  boxShadow: "none",
                  border: "none",
                  width: "100%",
                },

                headerTitle: {
                  fontSize: "28px",
                  fontWeight: "700",
                  color: "#172554",
                },

                headerSubtitle: {
                  color: "#64748b",
                },

                formButtonPrimary: {
                  backgroundColor: "#2563eb",
                  fontSize: "15px",
                  fontWeight: "600",
                },

                footerActionLink: {
                  color: "#2563eb",
                },

              },

              variables: {
                colorPrimary: "#2563eb",
                borderRadius: "10px",
              },
            }}
          />

        </div>

      </div>

    </div>
  );
}

export default Login;