import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";

const primaryButton = (bg, shadow) => ({
  padding: "12px 28px",
  backgroundColor: bg,
  color: "#ffffff",
  textDecoration: "none",
  borderRadius: "8px",
  fontWeight: "600",
  fontSize: "1rem",
  boxShadow: `0 2px 8px ${shadow}`,
  transition: "background-color 0.2s ease",
});

const features = [
  {
    icon: "🍕",
    title: "Fresh Ingredients",
    text: "Every dish is prepared fresh to order using carefully curated high-quality ingredients.",
  },
  {
    icon: "⚡",
    title: "Fast & Easy Ordering",
    text: "Order online, customize your cart, and track your food status live from the kitchen.",
  },
  {
    icon: "🪑",
    title: "Table Reservations",
    text: "Skip the waiting line! Check real-time table availability and reserve your slot instantly.",
  },
];

export default function Home() {
  const { user } = useAuth();

  const role = user?.role ? String(user.role).toUpperCase() : null;
  const isCustomerOrVisitor = !user || role === ROLES.CUSTOMER;

  // Prefer a real name; fall back to the part of the email before "@"
  const displayName =
    user?.name || user?.username || (user?.email ? user.email.split("@")[0] : "Valued Guest");

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "20px 0" }}>
      {/* Hero Section */}
      <section
        style={{
          textAlign: "center",
          padding: "50px 20px",
          backgroundColor: "#f8f9fa",
          borderRadius: "16px",
          border: "1px solid #e9ecef",
          marginBottom: "40px",
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.03)",
        }}
      >
        <h1
          style={{
            fontSize: "2.8rem",
            fontWeight: "800",
            color: "#1a1a1a",
            margin: "0 0 12px 0",
            letterSpacing: "-0.5px",
          }}
        >
          Welcome to Sai Ram Krishna Restaurant
        </h1>
        <p
          style={{
            fontSize: "1.15rem",
            color: "#555",
            maxWidth: "600px",
            margin: "0 auto 28px auto",
            lineHeight: "1.6",
          }}
        >
          {user
            ? `Welcome back, ${displayName}! Experience authentic flavors, quick table reservations, and seamless online ordering.`
            : "Experience authentic flavors, quick table reservations, and seamless online ordering straight to your table or home."}
        </p>

        <div style={{ display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
          <Link
            to="/menu"
            style={primaryButton("#28a745", "rgba(40, 167, 69, 0.3)")}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#218838")}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#28a745")}
          >
            Explore Menu
          </Link>

          {isCustomerOrVisitor && (
            <Link
              to="/booking"
              style={primaryButton("#007bff", "rgba(0, 123, 255, 0.3)")}
              onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#0056b3")}
              onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#007bff")}
            >
              Book a Table
            </Link>
          )}

          {role === ROLES.KITCHEN && (
            <Link to="/kitchen" style={primaryButton("#fd7e14", "rgba(253, 126, 20, 0.3)")}>
              Go to Kitchen
            </Link>
          )}

          {role === ROLES.ADMIN && (
            <Link to="/admin" style={primaryButton("#6f42c1", "rgba(111, 66, 193, 0.3)")}>
              Admin Portal
            </Link>
          )}
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "24px",
        }}
      >
        {features.map((f) => (
          <div
            key={f.title}
            style={{
              padding: "24px",
              borderRadius: "12px",
              border: "1px solid #f0f0f0",
              backgroundColor: "#ffffff",
              boxShadow: "0 2px 10px rgba(0, 0, 0, 0.04)",
            }}
          >
            <div style={{ fontSize: "2rem", marginBottom: "12px" }}>{f.icon}</div>
            <h3 style={{ margin: "0 0 8px 0", color: "#222" }}>{f.title}</h3>
            <p style={{ color: "#666", fontSize: "0.95rem", lineHeight: "1.5", margin: 0 }}>
              {f.text}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}