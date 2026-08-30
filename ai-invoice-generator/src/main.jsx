import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ClerkProvider } from "@clerk/clerk-react";

import App from "./App.jsx";
import "./index.css";

import { ThemeProvider } from "./context/ThemeProvider.jsx";


// ==========================================
// CLERK PUBLISHABLE KEY
// ==========================================

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;


// ==========================================
// CHECK KEY
// ==========================================

if (!PUBLISHABLE_KEY) {
  throw new Error(
    "Missing VITE_CLERK_PUBLISHABLE_KEY in .env"
  );
}


// ==========================================
// START REACT APP
// ==========================================

createRoot(document.getElementById("root")).render(
  <StrictMode>

    {/* Clerk Authentication */}
    <ClerkProvider publishableKey={PUBLISHABLE_KEY}>

      {/* Dark / Light Theme */}
      <ThemeProvider>

        <App />

      </ThemeProvider>

    </ClerkProvider>

  </StrictMode>
);