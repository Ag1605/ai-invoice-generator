import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";

import {
  UserButton,
  SignedIn,
  SignedOut,
} from "@clerk/clerk-react";

import { useTheme } from "../context/useTheme";


function Header() {

  const { theme, toggleTheme } = useTheme();


  return (
    <header className="site-header">

      <div className="header-container">


        {/* ==========================================
            LOGO
        ========================================== */}

        <Link
          to="/"
          className="logo"
        >

          <span className="logo-box">
            $
          </span>

          <span>
            AI Invoice
          </span>

        </Link>


        {/* ==========================================
            NAVIGATION
        ========================================== */}

        <nav className="nav-links">

          <a href="#features">
            Features
          </a>

          <a href="#how-it-works">
            How It Works
          </a>

          <a href="#faq">
            FAQ
          </a>

        </nav>


        {/* ==========================================
            RIGHT SIDE
        ========================================== */}

        <div className="header-actions">


          {/* ==========================================
              DARK / LIGHT MODE
          ========================================== */}

          <button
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


          {/* ==========================================
              WHEN USER IS NOT LOGGED IN
          ========================================== */}

          <SignedOut>

            {/* Login */}

            <Link
              to="/login"
              className="login-link"
            >
              Login
            </Link>


            {/* Sign Up */}

            <Link
              to="/signup"
              className="signup-button"
            >
              Sign Up
            </Link>

          </SignedOut>


          {/* ==========================================
              WHEN USER IS LOGGED IN
          ========================================== */}

          <SignedIn>

            {/* Dashboard */}

            <Link
              to="/dashboard"
              className="login-link"
            >
              Dashboard
            </Link>


            {/* Clerk User Menu */}

            <UserButton />

          </SignedIn>


        </div>

      </div>

    </header>
  );
}


export default Header;