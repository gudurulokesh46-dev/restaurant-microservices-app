import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { getOrderById } from "../../services/orderService";
import {
  payForOrder,
  getPaymentsForOrder,
  startUpiPayment,
  submitUpiReference,
} from "../../services/paymentService";

export default function Checkout() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  // NONE = not paid yet, VERIFYING = waiting for admin, PAID = done
  const [paymentState, setPaymentState] = useState("NONE");
  const [method, setMethod] = useState("RAZORPAY"); // RAZORPAY | UPI
  const [upi, setUpi] = useState(null);
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const orderData = await getOrderById(orderId);
        if (cancelled) return;
        setOrder(orderData);

        try {
          const payments = await getPaymentsForOrder(orderId);
          if (cancelled) return;
          if (payments.some((p) => p.status === "PAID")) {
            setPaymentState("PAID");
          } else if (payments.some((p) => p.status === "VERIFYING")) {
            setPaymentState("VERIFYING");
          }
        } catch {
          // Payment history is optional here; the backend also blocks double payment.
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load your order.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const chooseMethod = async (next) => {
    setError("");
    setMethod(next);

    if (next === "UPI" && !upi) {
      setBusy(true);
      try {
        setUpi(await startUpiPayment(orderId));
      } catch (err) {
        setError(err.message || "Could not start the QR payment.");
      } finally {
        setBusy(false);
      }
    }
  };

  const handleRazorpay = async () => {
    setError("");
    setBusy(true);
    try {
      await payForOrder(orderId);
      navigate("/orders", { state: { paid: true } });
    } catch (err) {
      setError(err.message || "Payment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReference = async () => {
    setError("");
    if (!reference.trim()) {
      setError("Please enter the UPI transaction ID.");
      return;
    }
    setBusy(true);
    try {
      await submitUpiReference({
        paymentId: upi.paymentId,
        upiReference: reference.trim(),
      });
      setPaymentState("VERIFYING");
    } catch (err) {
      setError(err.message || "Could not submit the transaction ID.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div style={cardStyle}>
        <p style={{ margin: 0 }}>Loading your order...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div style={cardStyle}>
        <p style={{ color: "#dc3545", marginTop: 0 }}>{error || "Order not found."}</p>
        <button onClick={() => navigate("/orders")} style={secondaryButton}>
          Go to My Orders
        </button>
      </div>
    );
  }

  const items = order.items ?? order.orderItems ?? [];
  const totalAmount = Number(order.totalAmount ?? order.total ?? 0);

  return (
    <div style={cardStyle}>
      <h2 style={{ margin: "0 0 4px 0", color: "#222" }}>Checkout</h2>
      <p style={{ margin: "0 0 20px 0", color: "#777", fontSize: "0.9rem" }}>
        Order #{order.id} · {order.status}
      </p>

      <div style={{ borderTop: "1px solid #eee" }}>
        {items.map((item, idx) => {
          const qty = Number(item.quantity) || 0;
          const price = Number(item.price) || 0;
          return (
            <div
              key={item.id ?? idx}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px 0",
                borderBottom: "1px solid #eee",
                color: "#333",
              }}
            >
              <span>
                {item.name || item.itemName || "Item"} × {qty}
              </span>
              <span>₹{(price * qty).toFixed(2)}</span>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "16px",
          fontSize: "1.1rem",
          fontWeight: "700",
          color: "#222",
        }}
      >
        <span>Total Amount</span>
        <span style={{ color: "#28a745" }}>₹{totalAmount.toFixed(2)}</span>
      </div>

      {error && (
        <p style={{ color: "#dc3545", marginTop: "16px", marginBottom: 0, fontSize: "0.9rem" }}>
          {error}
        </p>
      )}

      {/* ---------- Already paid ---------- */}
      {paymentState === "PAID" && (
        <>
          <p style={{ color: "#28a745", fontWeight: "600", marginTop: "20px" }}>
            ✓ This order has been paid.
          </p>
          <button onClick={() => navigate("/orders")} style={secondaryButton}>
            View My Orders
          </button>
        </>
      )}

      {/* ---------- Waiting for staff to confirm a QR payment ---------- */}
      {paymentState === "VERIFYING" && (
        <>
          <div
            style={{
              marginTop: "20px",
              padding: "14px",
              backgroundColor: "#fff3cd",
              border: "1px solid #ffe69c",
              borderRadius: "8px",
              color: "#664d03",
              fontSize: "0.92rem",
            }}
          >
            Your payment details were sent. The restaurant will confirm your payment shortly,
            and the order will then show as paid.
          </div>
          <button onClick={() => navigate("/orders")} style={secondaryButton}>
            View My Orders
          </button>
        </>
      )}

      {/* ---------- Choose how to pay ---------- */}
      {paymentState === "NONE" && (
        <>
          <p style={{ margin: "24px 0 8px 0", fontWeight: "600", color: "#333" }}>
            Choose payment method
          </p>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => chooseMethod("RAZORPAY")}
              style={method === "RAZORPAY" ? tabActive : tab}
            >
              Pay online
              <small style={tabSub}>Card / UPI / Netbanking</small>
            </button>
            <button
              onClick={() => chooseMethod("UPI")}
              style={method === "UPI" ? tabActive : tab}
            >
              Pay by QR
              <small style={tabSub}>Scan with any UPI app</small>
            </button>
          </div>

          {method === "RAZORPAY" && (
            <button
              onClick={handleRazorpay}
              disabled={busy}
              style={{ ...primaryButton, backgroundColor: busy ? "#8fd19e" : "#28a745" }}
            >
              {busy ? "Processing..." : `Pay ₹${totalAmount.toFixed(2)}`}
            </button>
          )}

          {method === "UPI" && (
            <div style={{ marginTop: "20px", textAlign: "center" }}>
              {busy && !upi && <p style={{ color: "#777" }}>Preparing QR code...</p>}

              {upi && (
                <>
                  <div
                    style={{
                      display: "inline-block",
                      padding: "14px",
                      backgroundColor: "#fff",
                      border: "1px solid #ddd",
                      borderRadius: "12px",
                    }}
                  >
                    <QRCodeSVG value={upi.upiUrl} size={200} level="M" />
                  </div>

                  <p style={{ margin: "14px 0 2px 0", color: "#777", fontSize: "0.85rem" }}>
                    Amount to pay
                  </p>
                  <div style={{ fontSize: "2rem", fontWeight: "700", color: "#222" }}>
                    ₹{Number(upi.amount).toFixed(2)}
                  </div>
                  <p style={{ margin: "6px 0 0 0", color: "#555", fontSize: "0.9rem" }}>
                    Pay to <strong>{upi.upiId}</strong> ({upi.payeeName})
                  </p>
                  <p style={{ margin: "6px 0 0 0", color: "#999", fontSize: "0.8rem" }}>
                    Scan with PhonePe, Google Pay or Paytm. The amount is filled in for you.
                  </p>

                  <a href={upi.upiUrl} style={{ display: "inline-block", marginTop: "10px", fontSize: "0.85rem" }}>
                    On your phone? Open UPI app
                  </a>

                  <div style={{ marginTop: "20px", textAlign: "left" }}>
                    <label
                      htmlFor="upiRef"
                      style={{ display: "block", fontWeight: "600", color: "#333", marginBottom: "6px" }}
                    >
                      After paying, enter the UPI transaction ID
                    </label>
                    <input
                      id="upiRef"
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="e.g. 412345678901"
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "10px 12px",
                        border: "1px solid #ced4da",
                        borderRadius: "6px",
                        fontSize: "1rem",
                      }}
                    />
                    <small style={{ color: "#888" }}>
                      You can find it in your UPI app under payment details (also called UTR or reference number).
                    </small>
                  </div>

                  <button
                    onClick={handleSubmitReference}
                    disabled={busy}
                    style={{ ...primaryButton, backgroundColor: busy ? "#8fd19e" : "#28a745" }}
                  >
                    {busy ? "Submitting..." : "I have paid"}
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const cardStyle = {
  maxWidth: "520px",
  margin: "40px auto",
  padding: "28px",
  backgroundColor: "#ffffff",
  borderRadius: "12px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  border: "1px solid #f0f0f0",
};

const tab = {
  flex: 1,
  padding: "12px 8px",
  backgroundColor: "#f8f9fa",
  color: "#333",
  border: "1px solid #ced4da",
  borderRadius: "8px",
  fontWeight: "600",
  fontSize: "0.95rem",
  cursor: "pointer",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "2px",
};

const tabActive = {
  ...tab,
  backgroundColor: "#e8f7ec",
  border: "2px solid #28a745",
  color: "#1d7a35",
};

const tabSub = { fontWeight: "400", fontSize: "0.72rem", color: "#777" };

const primaryButton = {
  width: "100%",
  padding: "12px",
  marginTop: "20px",
  color: "#ffffff",
  border: "none",
  borderRadius: "6px",
  fontWeight: "600",
  fontSize: "1rem",
  cursor: "pointer",
};

const secondaryButton = {
  width: "100%",
  padding: "12px",
  marginTop: "12px",
  backgroundColor: "#f8f9fa",
  color: "#333",
  border: "1px solid #ced4da",
  borderRadius: "6px",
  fontWeight: "600",
  cursor: "pointer",
};