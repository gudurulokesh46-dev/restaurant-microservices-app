import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../hooks/useCart";
import { createOrder } from "../../services/orderService";

// Same lookup order as CartContext
const getItemId = (item) => item.menuItemId ?? item.id;

export default function Cart() {
  const { cartItems, updateQuantity, removeFromCart, total, clearCart } = useCart();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  // updateQuantity takes a change (+1 / -1), not the new quantity.
  // The context removes the item automatically when it reaches 0.
  const handleDecrement = (item) => updateQuantity(getItemId(item), -1);
  const handleIncrement = (item) => updateQuantity(getItemId(item), 1);
  const handleRemove = (item) => removeFromCart(getItemId(item));

  const handleClear = () => {
    if (window.confirm("Remove all items from your cart?")) {
      clearCart();
    }
  };

  // Place the order, then go to the payment page for that order.
  const handleProceed = async () => {
    setError("");
    setPlacing(true);
    try {
      const orderData = {
        items: cartItems.map((item) => ({
          menuItemId: getItemId(item),
          name: item.name || item.itemName,
          price: Number(item.price) || 0,
          quantity: Number(item.quantity) || 0,
        })),
      };

      const res = await createOrder(orderData);
      const order = res?.data ?? res;
      const orderId = order?.id ?? order?.orderId;

      if (!orderId) {
        throw new Error("Order was created but no order id was returned.");
      }

      clearCart();
      navigate(`/checkout/${orderId}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not place your order. Please try again."
      );
    } finally {
      setPlacing(false);
    }
  };

  if (!cartItems || cartItems.length === 0) {
    return (
      <div
        style={{
          maxWidth: "500px",
          margin: "60px auto",
          padding: "40px 24px",
          textAlign: "center",
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          border: "1px solid #f0f0f0",
        }}
      >
        <div style={{ fontSize: "3rem", marginBottom: "12px" }}>🛒</div>
        <h2 style={{ margin: "0 0 8px 0", color: "#333" }}>Your Cart is Empty</h2>
        <p style={{ color: "#666", marginBottom: "24px", fontSize: "0.95rem" }}>
          Looks like you haven't added any items to your cart yet.
        </p>
        <button
          onClick={() => navigate("/menu")}
          style={{
            padding: "10px 24px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            fontWeight: "600",
            fontSize: "0.95rem",
            cursor: "pointer",
          }}
        >
          Explore Menu
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "580px",
        margin: "40px auto",
        padding: "28px",
        backgroundColor: "#ffffff",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        border: "1px solid #f0f0f0",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          borderBottom: "2px solid #f8f9fa",
          paddingBottom: "12px",
        }}
      >
        <h2 style={{ margin: 0, color: "#222" }}>Your Cart</h2>
        <button
          onClick={handleClear}
          style={{
            background: "none",
            border: "none",
            color: "#dc3545",
            cursor: "pointer",
            fontSize: "0.85rem",
            fontWeight: "600",
          }}
        >
          Clear Cart
        </button>
      </div>

      <div style={{ marginBottom: "20px" }}>
        {cartItems.map((item, idx) => {
          const itemId = getItemId(item);
          const price = Number(item.price) || 0;
          const quantity = Number(item.quantity) || 0;
          const itemTotal = price * quantity;

          return (
            <div
              key={itemId ?? idx}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 0",
                borderBottom: "1px solid #eee",
              }}
            >
              <div style={{ flex: 1, paddingRight: "12px" }}>
                <div style={{ fontWeight: "600", color: "#333", fontSize: "0.95rem" }}>
                  {item.name || item.itemName || "Item"}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#777", marginTop: "2px" }}>
                  ₹{price.toFixed(2)} each
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button onClick={() => handleDecrement(item)} style={qtyButtonStyle}>
                  -
                </button>
                <span style={{ fontWeight: "600", minWidth: "20px", textAlign: "center" }}>
                  {quantity}
                </span>
                <button onClick={() => handleIncrement(item)} style={qtyButtonStyle}>
                  +
                </button>
              </div>

              <div style={{ minWidth: "80px", textAlign: "right", fontWeight: "600", color: "#222" }}>
                ₹{itemTotal.toFixed(2)}
              </div>

              <button
                onClick={() => handleRemove(item)}
                title="Remove item"
                style={{
                  background: "none",
                  border: "none",
                  color: "#aaa",
                  cursor: "pointer",
                  fontSize: "1.1rem",
                  marginLeft: "12px",
                  padding: "4px 8px",
                }}
                onMouseOver={(e) => (e.currentTarget.style.color = "#dc3545")}
                onMouseOut={(e) => (e.currentTarget.style.color = "#aaa")}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: "12px",
          marginTop: "16px",
          fontSize: "1.1rem",
          fontWeight: "700",
          color: "#222",
        }}
      >
        <span>Total Amount</span>
        <span style={{ color: "#28a745" }}>₹{(Number(total) || 0).toFixed(2)}</span>
      </div>

      {error && (
        <p style={{ color: "#dc3545", marginTop: "16px", marginBottom: 0, fontSize: "0.9rem" }}>
          {error}
        </p>
      )}

      <button
        onClick={handleProceed}
        disabled={placing}
        style={{
          width: "100%",
          padding: "12px",
          marginTop: "24px",
          backgroundColor: placing ? "#8fd19e" : "#28a745",
          color: "#ffffff",
          border: "none",
          borderRadius: "6px",
          fontWeight: "600",
          fontSize: "1rem",
          cursor: placing ? "not-allowed" : "pointer",
          transition: "background-color 0.2s ease",
        }}
        onMouseOver={(e) => {
          if (!placing) e.currentTarget.style.backgroundColor = "#218838";
        }}
        onMouseOut={(e) => {
          if (!placing) e.currentTarget.style.backgroundColor = "#28a745";
        }}
      >
        {placing ? "Placing order..." : "Proceed to Checkout"}
      </button>
    </div>
  );
}

const qtyButtonStyle = {
  width: "28px",
  height: "28px",
  borderRadius: "4px",
  border: "1px solid #ced4da",
  backgroundColor: "#f8f9fa",
  cursor: "pointer",
  fontWeight: "bold",
};