import React, { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { getActiveOrders, updateOrderStatus } from "../../services/orderService";
import { ORDER_STATUS } from "../../utils/constants";
import OrderCard from "../../components/layout/OrderCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useSocket } from "../../hooks/useSocket";

const NEXT_STATUS = {
  [ORDER_STATUS.PENDING]: ORDER_STATUS.PREPARING,
  [ORDER_STATUS.PREPARING]: ORDER_STATUS.READY,
  [ORDER_STATUS.READY]: ORDER_STATUS.SERVED,
};

const ACTION_LABELS = {
  [ORDER_STATUS.PENDING]: "Start Preparing",
  [ORDER_STATUS.PREPARING]: "Mark as Ready",
  [ORDER_STATUS.READY]: "Mark as Served",
};

const ACTION_COLORS = {
  [ORDER_STATUS.PENDING]: "#fd7e14",
  [ORDER_STATUS.PREPARING]: "#007bff",
  [ORDER_STATUS.READY]: "#28a745",
};

const getOrderId = (order) => order.id ?? order.orderId;

// Oldest orders first (kitchen queue)
const getOrderTime = (order) =>
  new Date(order.orderDate || order.createdAt || 0).getTime() || 0;

export default function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await getActiveOrders();

      // Keep only orders the kitchen still has to work on
      const activeOrders = (Array.isArray(data) ? data : [])
        .filter((o) => NEXT_STATUS[o.status])
        .sort((a, b) => getOrderTime(a) - getOrderTime(b) || getOrderId(a) - getOrderId(b));

      setOrders(activeOrders);
      setError("");
    } catch (err) {
      console.error("Failed to fetch kitchen orders:", err);
      setError("Unable to connect to kitchen order queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    // Fallback polling in case the WebSocket is down
    const interval = setInterval(fetchOrders, 15000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Live refresh when any order changes
  useSocket("/topic/orders", fetchOrders);

  const handleAdvance = async (orderId, currentStatus) => {
    const next = NEXT_STATUS[currentStatus];
    if (!next) return;

    setUpdatingId(orderId);

    // Optimistic update
    setOrders((prev) =>
      prev.map((o) => (getOrderId(o) === orderId ? { ...o, status: next } : o))
    );

    try {
      await updateOrderStatus(orderId, next);
    } catch (err) {
      console.error(`Failed to update status for order #${orderId}:`, err);
      toast.error(err?.message || "Failed to update order status.");
    } finally {
      // Refresh from the server: confirms the change, or reverts a failed one
      await fetchOrders();
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading kitchen orders..." />;

  return (
    <div style={{ maxWidth: "1000px", margin: "40px auto", padding: "0 20px" }}>
      {/* Header Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "28px",
          borderBottom: "2px solid #e9ecef",
          paddingBottom: "16px",
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px 0", color: "#222" }}>🍳 Kitchen Display System</h2>
          <p style={{ margin: 0, color: "#666", fontSize: "0.9rem" }}>
            Live active order queue
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              padding: "6px 14px",
              borderRadius: "20px",
              backgroundColor: "#28a745",
              color: "#fff",
              fontWeight: "700",
              fontSize: "0.85rem",
            }}
          >
            {orders.length} Active {orders.length === 1 ? "Order" : "Orders"}
          </span>
          <button
            onClick={fetchOrders}
            style={{
              padding: "8px 14px",
              backgroundColor: "#f8f9fa",
              border: "1px solid #ced4da",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "0.85rem",
            }}
          >
            🔄 Sync
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 16px",
            backgroundColor: "#f8d7da",
            color: "#721c24",
            borderRadius: "6px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      {orders.length === 0 && !error ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e9ecef",
            boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: "12px" }}>✅</div>
          <h3 style={{ margin: "0 0 8px 0", color: "#333" }}>All caught up!</h3>
          <p style={{ color: "#666", margin: 0 }}>
            There are no active orders in the queue right now.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          {orders.map((order) => {
            const orderId = getOrderId(order);
            const nextStatus = NEXT_STATUS[order.status];
            const isUpdating = updatingId === orderId;

            const actionButton = nextStatus ? (
              <button
                disabled={isUpdating}
                onClick={() => handleAdvance(orderId, order.status)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: ACTION_COLORS[order.status] || "#28a745",
                  color: "#ffffff",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                  cursor: isUpdating ? "not-allowed" : "pointer",
                  opacity: isUpdating ? 0.7 : 1,
                  transition: "background-color 0.2s ease",
                  marginTop: "12px",
                }}
              >
                {isUpdating
                  ? "Updating..."
                  : ACTION_LABELS[order.status] || `Mark as ${nextStatus}`}
              </button>
            ) : null;

            return <OrderCard key={orderId} order={order} action={actionButton} />;
          })}
        </div>
      )}
    </div>
  );
}