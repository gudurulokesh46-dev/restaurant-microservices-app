import React, { useState } from "react";
import { useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";
import { loginUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";

// Only allow redirects to pages inside this app
const isSafePath = (path) =>
  typeof path === "string" &&
  path.startsWith("/") &&
  !path.startsWith("//") &&
  !path.startsWith("/login") &&
  !path.startsWith("/register");

const homeForRole = (role) => {
  const r = String(role || "").toUpperCase();
  if (r === ROLES.ADMIN) return "/admin";
  if (r === ROLES.KITCHEN) return "/kitchen";
  return "/";
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Page the user wanted before being sent to login (from a route guard or a 401 redirect)
  const fromState = location.state?.from;
  const requested =
    searchParams.get("redirect") ||
    (fromState ? `${fromState.pathname || ""}${fromState.search || ""}` : "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const res = await loginUser({ email: email.trim(), password });

      // loginUser already returns the response body and stores the token
      const token =
        res?.token || res?.jwt || res?.accessToken || res?.data?.token;

      if (!token) {
        throw new Error("Invalid server response: JWT token is missing.");
      }

      // Updates the auth context; returns the user, or null if the token is unreadable
      const loggedInUser = login(token);
      if (!loggedInUser) {
        throw new Error("Login succeeded but the session token could not be read.");
      }

      const target = isSafePath(requested) ? requested : homeForRole(loggedInUser.role);
      navigate(target, { replace: true });
    } catch (err) {
      console.error("Login attempt failed:", err);

      if (err?.status === 401 || err?.status === 403) {
        setError("Invalid email or password.");
      } else {
        setError(err?.message || "Login failed. Please try again.");
      }
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "70vh",
        padding: "20px",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "380px",
          padding: "32px 28px",
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
          border: "1px solid #f0f0f0",
          boxSizing: "border-box",
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: "24px", textAlign: "center", color: "#222" }}>
          Welcome Back
        </h2>

        {error && (
          <div
            style={{
              color: "#dc3545",
              backgroundColor: "#f8d7da",
              border: "1px solid #f5c6cb",
              padding: "10px 12px",
              borderRadius: "6px",
              fontSize: "0.9rem",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        <div style={{ marginBottom: "16px" }}>
          <label style={labelStyle}>Email Address</label>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: "20px" }}>
          <label style={labelStyle}>Password</label>
          <input
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            backgroundColor: "#007bff",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            fontWeight: "600",
            fontSize: "1rem",
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.7 : 1,
            transition: "background-color 0.2s ease",
          }}
          onMouseOver={(e) => !loading && (e.currentTarget.style.backgroundColor = "#0056b3")}
          onMouseOut={(e) => !loading && (e.currentTarget.style.backgroundColor = "#007bff")}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p style={{ marginTop: "20px", textAlign: "center", fontSize: "0.9rem", color: "#666" }}>
          Don't have an account?{" "}
          <Link to="/register" style={{ color: "#007bff", textDecoration: "none", fontWeight: "600" }}>
            Register here
          </Link>
        </p>
      </form>
    </div>
  );
}

const labelStyle = {
  display: "block",
  marginBottom: "6px",
  fontWeight: "500",
  fontSize: "0.9rem",
  color: "#444",
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "6px",
  border: "1px solid #ced4da",
  boxSizing: "border-box",
  fontSize: "0.95rem",
};