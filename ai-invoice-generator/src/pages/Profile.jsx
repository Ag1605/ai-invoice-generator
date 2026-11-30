
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Profile.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function getCsrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("csrfToken="));

  return cookie
    ? decodeURIComponent(cookie.substring("csrfToken=".length))
    : "";
}

async function apiRequest(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    const token = getCsrfToken();

    if (!token) {
      throw new Error("Security token missing. Please refresh the page.");
    }

    headers["X-CSRF-Token"] = token;
  }

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function Profile() {
  const [email, setEmail] = useState("");
  const [business, setBusiness] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    taxId: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await apiRequest(`${API_URL}/api/profile`);

        if (!active) return;

        const profile = data.profile || {};
        const savedBusiness = profile.business || {};

        setEmail(profile.email || "");

        setBusiness({
          name: savedBusiness.name || "",
          email: savedBusiness.email || profile.email || "",
          phone: savedBusiness.phone || "",
          address: savedBusiness.address || "",
          taxId: savedBusiness.taxId || "",
        });
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setBusiness((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`${API_URL}/api/profile/business`, {
        method: "PATCH",
        body: JSON.stringify({
          business,
        }),
      });

      setSuccess("Business profile saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <header className="profile-header">
        <Link to="/dashboard" className="profile-back-link">
          ← Dashboard
        </Link>

        <span className="profile-brand">AI Invoice</span>
      </header>

      <main className="profile-container">
        <div className="profile-heading">
          <span className="profile-badge">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>
            Manage your account and business information.
            Business details will prefill your invoices.
          </p>
        </div>

        <section className="profile-card">
          <h2>Account Information</h2>

          <div className="profile-field">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              readOnly
            />
          </div>
        </section>

        <form className="profile-card" onSubmit={handleSave}>
          <h2>Business Information</h2>

          <p className="profile-section-description">
            These details will be used in the Bill From
            section of your invoices.
          </p>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label htmlFor="business-name">Business Name</label>
              <input
                id="business-name"
                name="name"
                value={business.name}
                onChange={handleChange}
                placeholder="Your business name"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="business-email">Business Email</label>
              <input
                id="business-email"
                name="email"
                type="email"
                value={business.email}
                onChange={handleChange}
                placeholder="business@example.com"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="business-phone">Phone</label>
              <input
                id="business-phone"
                name="phone"
                type="tel"
                value={business.phone}
                onChange={handleChange}
                placeholder="Business phone number"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="business-tax">GSTIN / Tax ID</label>
              <input
                id="business-tax"
                name="taxId"
                value={business.taxId}
                onChange={handleChange}
                placeholder="GSTIN or tax identification number"
              />
            </div>

            <div className="profile-field profile-full-width">
              <label htmlFor="business-address">Business Address</label>
              <textarea
                id="business-address"
                name="address"
                rows="4"
                value={business.address}
                onChange={handleChange}
                placeholder="Enter your business address"
              />
            </div>
          </div>

          {error && (
            <div className="profile-message profile-error">
              {error}
            </div>
          )}

          {success && (
            <div className="profile-message profile-success">
              {success}
            </div>
          )}

          <div className="profile-actions">
            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default Profile;
