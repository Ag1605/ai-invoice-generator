
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Moon, Sun } from "lucide-react";

import { useTheme } from "../context/useTheme";
import { useAuth } from "../context/AuthContext";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function getCsrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : "";
}

function Header() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRF-Token": getCsrfToken(),
        },
      });

      if (!response.ok) {
        throw new Error("Unable to log out. Please try again.");
      }

      logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="site-header">
      <div className="header-container">
        {/* Logo */}
        <Link to="/" className="logo">
          <span className="logo-box">$</span>
          <span>AI Invoice</span>
        </Link>

        {/* Navigation */}
        <nav className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#faq">FAQ</a>
        </nav>

        {/* Right Side */}
        <div className="header-actions">
          {/* Theme Toggle */}
          <button
            type="button"
            className="theme-button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

          {/* Logged Out */}
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="login-link">
                Login
              </Link>

              <Link to="/signup" className="signup-button">
                Sign Up
              </Link>
            </>
          ) : (
            <>
              {/* Logged In */}
              <Link to="/dashboard" className="login-link">
                Dashboard
              </Link>

              <span className="header-user-name">
                {user?.name || user?.email || "Account"}
              </span>

              <button
                type="button"
                className="logout-link"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
