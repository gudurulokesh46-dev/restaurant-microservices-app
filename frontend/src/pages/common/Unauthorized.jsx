import React from "react";
import { Link } from "react-router-dom";

export default function Unauthorized() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "65vh",
        textAlign: "center",
        padding: "40px 20px",
      }}
    >
      <div
        style={{
          maxWidth: "480px",
          width: "100%",
          padding: "40px 30px",
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
          border: "1px solid #f0f0f0",
        }}
      >
        <h1
          style={{
            fontSize: "5rem",
            margin: "0 0 10px 0",
            fontWeight: "800",
            color: "#ffc107",
            lineHeight: "1",
          }}
        >
          403
        </h1>

        <h2
          style={{
            fontSize: "1.5rem",
            color: "#222",
            marginBottom: "12px",
            fontWeight: "600",
          }}
        >
          Access Denied
        </h2>

        <p
          style={{
            color: "#666",
            fontSize: "0.95rem",
            lineHeight: "1.5",
            marginBottom: "28px",
          }}
        >
          You don't have the required permissions to view this page. Please contact an administrator if you believe this is an error.
        </p>

        <Link
          to="/"
          style={{
            display: "inline-block",
            padding: "10px 24px",
            backgroundColor: "#007bff",
            color: "#ffffff",
            textDecoration: "none",
            borderRadius: "6px",
            fontWeight: "600",
            fontSize: "0.95rem",
            transition: "background-color 0.2s ease",
          }}
          onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#0056b3")}
          onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#007bff")}
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
}