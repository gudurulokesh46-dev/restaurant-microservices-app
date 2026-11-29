import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { getMyOrders } from "../../services/orderService";
import { useAuth } from "../../hooks/useAuth";
import { useSocket } from "../../hooks/useSocket";
import OrderCard from "../../components/layout/OrderCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const getOrderTime = (order) =>
  new Date(order.orderDate || order.createdAt || 0).getTime() || 0;

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();

  const userId = user?.id;

  const fetchOrders = useCallback(async () => {
    if (userId == null) {
      setError("We couldn't identify your account. Please log out and log in again.");
      setLoading(false);
      return;
    }

    try {
      const data = await getMyOrders(userId);

      // Newest orders first
      const sorted = [...(Array.isArray(data) ? data : [])].sort(
        (a, b) => getOrderTime(b) - getOrderTime(a) || Number(b.id || 0) - Number(a.id || 0)
      );

      setOrders(sorted);
      setError("");
    } catch (err) {
      console.error("Failed to load user orders:", err);
      setError(err?.message || "Could not fetch your orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Live status updates when the kitchen or admin changes an order
  useSocket("/topic/orders", fetchOrders);

  if (loading) return <LoadingSpinner text="Loading your orders..." />;

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "20px 0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <h2 style={{ margin: 0, color: "#222" }}>Your Orders</h2>
        <button
          onClick={fetchOrders}
          style={{
            padding: "8px 14px",
            backgroundColor: "#f8f9fa",
            border: "1px solid #ced4da",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "0.85rem",
            fontWeight: "600",
          }}
        >
          🔄 Refresh Status
        </button>
      </div>

      {error && (
        <div
          style={{
            color: "#dc3545",
            backgroundColor: "#f8d7da",
            padding: "12px",
            borderRadius: "6px",
            marginBottom: "20px",
            fontSize: "0.9rem",
          }}
        >
          {error}
        </div>
      )}

      {orders.length === 0 && !error ? (
        <div
          style={{
            textAlign: "center",
            padding: "48px 20px",
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #f0f0f0",
            boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>🧾</div>
          <h3 style={{ margin: "0 0 8px 0", color: "#333" }}>No orders placed yet</h3>
          <p style={{ color: "#666", marginBottom: "20px", fontSize: "0.95rem" }}>
            Explore our delicious menu and place your first order.
          </p>
          <Link
            to="/menu"
            style={{
              padding: "10px 20px",
              backgroundColor: "#28a745",
              color: "#fff",
              textDecoration: "none",
              borderRadius: "6px",
              fontWeight: "600",
              fontSize: "0.9rem",
              display: "inline-block",
            }}
          >
            Browse Menu
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {orders.map((order, idx) => (
            <OrderCard key={order.id ?? order.orderId ?? idx} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}