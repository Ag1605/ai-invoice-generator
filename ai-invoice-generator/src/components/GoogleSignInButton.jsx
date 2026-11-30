import { useEffect, useRef, useState } from "react";

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

export default function GoogleSignInButton({ onCredential, disabled = false }) {
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const [scriptError, setScriptError] = useState("");

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) {
      return undefined;
    }

    let cancelled = false;
    let scriptElement = document.querySelector(
      `script[src="${GOOGLE_SCRIPT_URL}"]`
    );

    const renderGoogleButton = () => {
      if (
        cancelled ||
        !containerRef.current ||
        !window.google?.accounts?.id
      ) {
        return;
      }

      containerRef.current.innerHTML = "";

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            callbackRef.current(response.credential);
          }
        },
        auto_select: false
      });

      const buttonWidth = Math.min(360, Math.max(240, Math.floor(
        containerRef.current.getBoundingClientRect().width
      )));
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline", size: "large", text: "signin_with",
        shape: "pill", width: buttonWidth, logo_alignment: "left"
      });
    };

    const handleScriptError = () => {
      if (!cancelled) {
        setScriptError("Google sign-in could not load. Check your internet connection.");
      }
    };

    if (scriptElement) {
      if (window.google?.accounts?.id) {
        renderGoogleButton();
      } else {
        scriptElement.addEventListener("load", renderGoogleButton, { once: true });
        scriptElement.addEventListener("error", handleScriptError, { once: true });
      }
    } else {
      scriptElement = document.createElement("script");
      scriptElement.src = GOOGLE_SCRIPT_URL;
      scriptElement.async = true;
      scriptElement.defer = true;
      scriptElement.onload = renderGoogleButton;
      scriptElement.onerror = handleScriptError;
      document.head.appendChild(scriptElement);
    }

    return () => {
      cancelled = true;
      if (scriptElement) {
        scriptElement.removeEventListener("load", renderGoogleButton);
        scriptElement.removeEventListener("error", handleScriptError);
      }
    };
  }, [clientId]);

  return (
    <div className={`google-signin-area${disabled ? " is-disabled" : ""}`}>
      <div ref={containerRef} className="google-signin-button" />
      {!clientId && (
        <p className="auth-error google-signin-error" role="alert">
          Google sign-in is not configured. Add VITE_GOOGLE_CLIENT_ID to frontend .env.
        </p>
      )}
      {scriptError && (
        <p className="auth-error google-signin-error" role="alert">
          {scriptError}
        </p>
      )}
    </div>
  );
}
