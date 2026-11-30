
/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const AuthContext = createContext(null);

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function getCsrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  if (!cookie) {
    return null;
  }

  try {
    return decodeURIComponent(cookie.substring("csrfToken=".length));
  } catch {
    return null;
  }
}

async function refreshSession() {
  const csrfToken = getCsrfToken();

  if (!csrfToken) {
    return false;
  }

  try {
    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: {
        "X-CSRF-Token": csrfToken,
      },
    });

    return response.ok;
  } catch (error) {
    console.error("Session refresh failed:", error);
    return false;
  }
}

async function fetchCurrentUser() {
  return fetch(`${API_URL}/api/auth/me`, {
    method: "GET",
    credentials: "include",
  });
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Prevent duplicate auth checks during React Strict Mode startup.
  const authCheckRef = useRef(null);

  const checkAuth = useCallback(async () => {
    if (authCheckRef.current) {
      return authCheckRef.current;
    }

    const authCheck = (async () => {
      try {
        let response = await fetchCurrentUser();

        // Refresh only when the access token is unauthorized.
        if (response.status === 401) {
          const refreshed = await refreshSession();

          if (refreshed) {
            response = await fetchCurrentUser();
          }
        }

        if (!response.ok) {
          setUser(null);
          return null;
        }

        const data = await response.json();
        const currentUser = data.user || null;

        setUser(currentUser);
        return currentUser;
      } catch (error) {
        console.error("Authentication check failed:", error);
        setUser(null);
        return null;
      }
    })();

    authCheckRef.current = authCheck;

    try {
      return await authCheck;
    } finally {
      authCheckRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initializeAuth = async () => {
      try {
        await checkAuth();
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      active = false;
    };
  }, [checkAuth]);

  const login = useCallback((userData) => {
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
