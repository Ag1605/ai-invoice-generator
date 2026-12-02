
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Login.css";
import heroImage from "../assets/hero.webp";
import { useTheme } from "../context/useTheme";
import DashboardEffects from "../components/DashboardEffects";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function ForgotPassword() {
  const { theme } = useTheme();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            email: email.trim()
          })
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to request a reset link."
        );
      }

      setMessage(
        data.message ||
          "If an account exists for that email, a reset link has been sent."
      );
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`login-page home-page auth-theme-page ${theme}-theme`}
    >
      {/* Same background as Login and Signup */}
      <div
        className="hero-background auth-background"
        style={{
          backgroundImage: `url(${heroImage})`
        }}
      />

      <div className="hero-overlay auth-overlay" />

      {/* Same background effects */}
      <DashboardEffects showMusic={false} />

      <div className="login-container">
        <div className="login-header">
          <h1>Forgot Password?</h1>

          <p>
            Enter your account email to request a reset link.
          </p>
        </div>

        <form
          className="custom-auth-form reset-password-form"
          onSubmit={handleSubmit}
        >
          {message && (
            <p className="auth-success" role="status">
              {message}
            </p>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <div className="auth-field">
            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="Enter your email"
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <button
            className="auth-submit-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Sending..."
              : "Send Reset Link"}
          </button>
        </form>

        <p className="auth-switch">
          <Link to="/login">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
