import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAllPayments,
  confirmPayment,
  rejectPayment,
} from "../../services/paymentService";

const STATUS_STYLE = {
  CREATED: { label: "Not paid", color: "#6c757d", bg: "#e2e3e5" },
  VERIFYING: { label: "Needs check", color: "#fd7e14", bg: "#fff3cd" },
  PAID: { label: "Paid", color: "#28a745", bg: "#d4edda" },
  FAILED: { label: "Rejected / failed", color: "#dc3545", bg: "#f8d7da" },
};

const FILTERS = ["VERIFYING", "PAID", "FAILED", "CREATED", "ALL"];

// LocalDateTime can arrive as an ISO string or as [y, m, d, h, min, s]
const formatDate = (value) => {
  if (!value) return "-";
  const date = Array.isArray(value)
    ? new Date(value[0], value[1] - 1, value[2], value[3] || 0, value[4] || 0, value[5] || 0)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("VERIFYING");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      setPayments(await getAllPayments());
    } catch (err) {
      setError(err.message || "Could not load payments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const result = { ALL: payments.length };
    payments.forEach((p) => {
      result[p.status] = (result[p.status] || 0) + 1;
    });
    return result;
  }, [payments]);

  const visible = useMemo(
    () => (filter === "ALL" ? payments : payments.filter((p) => p.status === filter)),
    [payments, filter]
  );

  const handleConfirm = async (p) => {
    const ok = window.confirm(
      `Confirm that ₹${Number(p.amount).toFixed(2)} was received for order #${p.orderId}?\n\nTransaction ID: ${p.upiReference}\n\nCheck your UPI / bank app first.`
    );
    if (!ok) return;

    setBusyId(p.id);
    setError("");
    try {
      await confirmPayment(p.id);
      await load();
    } catch (err) {
      setError(err.message || "Could not confirm the payment.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (p) => {
    const ok = window.confirm(
      `Reject the payment for order #${p.orderId}?\n\nThe customer will have to pay again.`
    );
    if (!ok) return;

    setBusyId(p.id);
    setError("");
    try {
      await rejectPayment(p.id);
      await load();
    } catch (err) {
      setError(err.message || "Could not reject the payment.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <h2 style={{ margin: 0, color: "#222" }}>Payments</h2>
        <button onClick={load} disabled={loading} style={refreshButton}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" }}>
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: "6px 14px",
              borderRadius: "999px",
              border: "1px solid " + (filter === f ? "#007bff" : "#ced4da"),
              backgroundColor: filter === f ? "#e6f0ff" : "#fff",
              color: filter === f ? "#007bff" : "#444",
              fontWeight: filter === f ? "600" : "400",
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            {f === "ALL" ? "All" : STATUS_STYLE[f].label} ({counts[f] || 0})
          </button>
        ))}
      </div>

      {error && <p style={{ color: "#dc3545" }}>{error}</p>}

      {!loading && visible.length === 0 && (
        <p style={{ color: "#777" }}>No payments in this view.</p>
      )}

      {visible.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa", textAlign: "left" }}>
                <th style={th}>#</th>
                <th style={th}>Order</th>
                <th style={th}>Amount</th>
                <th style={th}>Method</th>
                <th style={th}>Transaction ID</th>
                <th style={th}>Status</th>
                <th style={th}>Time</th>
                <th style={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => {
                const style = STATUS_STYLE[p.status] || STATUS_STYLE.CREATED;
                const canReview = p.method === "UPI_QR" && p.status === "VERIFYING";
                return (
                  <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={td}>{p.id}</td>
                    <td style={td}>#{p.orderId}</td>
                    <td style={td}>₹{Number(p.amount).toFixed(2)}</td>
                    <td style={td}>{p.method === "UPI_QR" ? "UPI QR" : "Razorpay"}</td>
                    <td style={{ ...td, fontFamily: "monospace" }}>{p.upiReference || "-"}</td>
                    <td style={td}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          fontSize: "0.78rem",
                          fontWeight: "600",
                          color: style.color,
                          backgroundColor: style.bg,
                        }}
                      >
                        {style.label}
                      </span>
                    </td>
                    <td style={td}>{formatDate(p.createdAt)}</td>
                    <td style={td}>
                      {canReview ? (
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            onClick={() => handleConfirm(p)}
                            disabled={busyId === p.id}
                            style={{ ...actionButton, backgroundColor: "#28a745" }}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => handleReject(p)}
                            disabled={busyId === p.id}
                            style={{ ...actionButton, backgroundColor: "#dc3545" }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const th = { padding: "10px 12px", borderBottom: "2px solid #e0e0e0", color: "#444" };
const td = { padding: "10px 12px", color: "#333", verticalAlign: "middle" };

const refreshButton = {
  padding: "8px 16px",
  backgroundColor: "#f8f9fa",
  border: "1px solid #ced4da",
  borderRadius: "6px",
  cursor: "pointer",
  fontWeight: "600",
};

const actionButton = {
  padding: "6px 12px",
  color: "#fff",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "0.8rem",
};