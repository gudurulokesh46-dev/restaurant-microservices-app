import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../../services/authService";

// Returns an error message, or "" if the password is acceptable
const validatePassword = (password) => {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  return "";
};

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const redirectTimer = useRef(null);

  // Cancel the pending redirect if the user leaves this page
  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError("");
    setSuccessMsg("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }

    const passwordProblem = validatePassword(password);
    if (passwordProblem) {
      setError(passwordProblem);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    // No role is sent: the server must always create CUSTOMER accounts here
    const payload = {
      name: cleanName,
      username: cleanEmail,
      email: cleanEmail,
      password,
    };

    try {
      await registerUser(payload);
      setSuccessMsg("Account created successfully! Redirecting to login...");

      redirectTimer.current = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      console.error("Registration failed:", err);

      if (err?.status === 409) {
        setError("An account with this email already exists. Try logging in instead.");
      } else {
        setError(err?.message || "Registration failed. Please check your details and try again.");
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
        minHeight: "80vh",
        padding: "20px",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "380px",
          padding: "32px",
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          border: "1px solid #f0f0f0",
          boxSizing: "border-box",
        }}
      >
        <h2 style={{ textAlign: "center", marginBottom: "24px", color: "#222" }}>
          Create Account
        </h2>

        {error && (
          <div
            style={{
              padding: "10px",
              borderRadius: "6px",
              backgroundColor: "#f8d7da",
              color: "#721c24",
              fontSize: "0.85rem",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            style={{
              padding: "10px",
              borderRadius: "6px",
              backgroundColor: "#d4edda",
              color: "#155724",
              fontSize: "0.85rem",
              marginBottom: "16px",
            }}
          >
            {successMsg}
          </div>
        )}

        <label style={labelStyle}>
          Full Name
          <input
            type="text"
            required
            autoComplete="name"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Email Address
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Password
          <input
            type="password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters, with a letter and a number"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={{ ...labelStyle, marginBottom: "20px" }}>
          Confirm Password
          <input
            type="password"
            required
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={inputStyle}
          />
        </label>

        <button
          type="submit"
          disabled={loading || Boolean(successMsg)}
          style={{
            width: "100%",
            padding: "12px",
            backgroundColor: loading ? "#a0c4ff" : "#007bff",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            fontSize: "1rem",
            fontWeight: "600",
            cursor: loading ? "not-allowed" : "pointer",
            transition: "background-color 0.2s ease",
          }}
        >
          {loading ? "Creating account..." : "Register"}
        </button>

        <p style={{ marginTop: "16px", textAlign: "center", fontSize: "0.9rem", color: "#666" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#007bff", textDecoration: "none", fontWeight: "600" }}>
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}

const labelStyle = {
  display: "block",
  marginBottom: "14px",
  color: "#444",
  fontSize: "0.9rem",
};

const inputStyle = {
  width: "100%",
  padding: "10px 12px",
  marginTop: "6px",
  borderRadius: "6px",
  border: "1px solid #ced4da",
  fontSize: "0.95rem",
  boxSizing: "border-box",
};