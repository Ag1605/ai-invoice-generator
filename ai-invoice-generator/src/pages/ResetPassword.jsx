
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./Login.css";
import heroImage from "../assets/hero.webp";
import { useTheme } from "../context/useTheme";
import DashboardEffects from "../components/DashboardEffects";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function ResetPassword() {
  const { theme } = useTheme();

  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || success) return;

    setMessage("");
    setError("");

    if (!token) {
      setError(
        "The reset link is missing its token. Request a new link."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            token,
            password
          })
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Password reset failed."
        );
      }

      setMessage(
        data.message ||
          "Password reset successful. You can now sign in."
      );

      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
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
      {/* Same background as Forgot Password */}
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
          <h1>Set New Password</h1>

          <p>
            Choose a new password for your account.
          </p>
        </div>

        <form
          className="custom-auth-form"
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
            <label htmlFor="password">
              New Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={12}
              required
              disabled={loading || success}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirmPassword">
              Confirm New Password
            </label>

            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              placeholder="Confirm new password"
              autoComplete="new-password"
              required
              disabled={loading || success}
            />
          </div>

          <button
            className="auth-submit-button"
            type="submit"
            disabled={loading || success}
          >
            {success
              ? "Password Updated"
              : loading
                ? "Updating..."
                : "Reset Password"}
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
