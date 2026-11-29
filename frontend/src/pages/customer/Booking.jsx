import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkAvailability, createBooking } from "../../services/bookingService";
import { useAuth } from "../../hooks/useAuth";

// Today's date in the user's local time, formatted YYYY-MM-DD
const getLocalToday = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// Accepts true / false / "true" / { available } / { data: { available } }
const readAvailability = (res) => {
  const value =
    typeof res === "object" && res !== null
      ? res.available ?? res.data?.available ?? res.data
      : res;
  return value === true || value === "true";
};

export default function Booking() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [available, setAvailable] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const { user } = useAuth();
  const navigate = useNavigate();

  const today = getLocalToday();

  // Returns an error message, or "" if the form is valid
  const validate = () => {
    if (!date || !time) return "Please select both a date and time first.";

    const guestCount = Number(guests);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
      return "Number of guests must be between 1 and 20.";
    }

    const selected = new Date(`${date}T${time}`);
    if (Number.isNaN(selected.getTime())) return "Please enter a valid date and time.";
    if (selected < new Date()) return "Please choose a time in the future.";

    return "";
  };

  const handleCheckAvailability = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setChecking(true);
    setAvailable(null);

    try {
      const res = await checkAvailability(date, time, Number(guests));
      setAvailable(readAvailability(res));
    } catch (err) {
      console.error("Availability check failed:", err);
      setError(err?.message || "Could not check availability. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const handleBook = async () => {
    if (!user) {
      setError("You must be logged in to make a booking.");
      return;
    }

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setSubmitting(true);
    setError("");

    const guestCount = Number(guests);
    const bookingPayload = {
      ...(user.id != null ? { userId: user.id } : {}),
      customerName: user.name || user.username || undefined,
      date,
      time,
      partySize: guestCount,
      guests: guestCount, // keep whichever name your backend DTO uses
    };

    try {
      await createBooking(bookingPayload);
      setSuccess(true);
    } catch (err) {
      console.error("Booking creation failed:", err);
      setError(err?.message || "Could not create booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Any change to the form means the availability result is out of date
  const handleFieldChange = (setter) => (e) => {
    setter(e.target.value);
    setAvailable(null);
    if (error) setError("");
  };

  if (success) {
    return (
      <div
        style={{
          maxWidth: "480px",
          margin: "60px auto",
          padding: "32px 24px",
          textAlign: "center",
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          border: "1px solid #e9ecef",
        }}
      >
        <div style={{ fontSize: "3rem", marginBottom: "12px" }}>🎉</div>
        <h2 style={{ margin: "0 0 12px 0", color: "#28a745" }}>Table Booked!</h2>
        <p style={{ color: "#555", fontSize: "1rem", lineHeight: "1.5", marginBottom: "24px" }}>
          Your reservation for <strong>{guests} guest(s)</strong> on <strong>{date}</strong> at{" "}
          <strong>{time}</strong> has been submitted.
        </p>
        <button
          onClick={() => navigate("/")}
          style={{
            padding: "10px 24px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            fontWeight: "600",
            cursor: "pointer",
            fontSize: "0.95rem",
          }}
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "440px",
        margin: "40px auto",
        padding: "30px 24px",
        borderRadius: "12px",
        backgroundColor: "#ffffff",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        border: "1px solid #f0f0f0",
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: "20px", textAlign: "center", color: "#222" }}>
        Book a Table
      </h2>

      <div style={{ marginBottom: "16px" }}>
        <label style={labelStyle}>Date</label>
        <input
          type="date"
          min={today}
          value={date}
          onChange={handleFieldChange(setDate)}
          style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label style={labelStyle}>Time</label>
        <input
          type="time"
          value={time}
          onChange={handleFieldChange(setTime)}
          style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: "20px" }}>
        <label style={labelStyle}>Number of Guests</label>
        <input
          type="number"
          min={1}
          max={20}
          value={guests}
          onChange={handleFieldChange(setGuests)}
          style={inputStyle}
        />
      </div>

      {error && (
        <div
          style={{
            color: "#dc3545",
            backgroundColor: "#f8d7da",
            padding: "10px 12px",
            borderRadius: "6px",
            fontSize: "0.9rem",
            marginBottom: "16px",
          }}
        >
          {error}
        </div>
      )}

      {available === null && (
        <button
          disabled={checking}
          onClick={handleCheckAvailability}
          style={{
            width: "100%",
            padding: "12px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            fontWeight: "600",
            fontSize: "1rem",
            cursor: checking ? "not-allowed" : "pointer",
            opacity: checking ? 0.7 : 1,
          }}
        >
          {checking ? "Checking Availability..." : "Check Availability"}
        </button>
      )}

      {available === true && (
        <div>
          <div
            style={{
              color: "#155724",
              backgroundColor: "#d4edda",
              padding: "10px 12px",
              borderRadius: "6px",
              fontSize: "0.9rem",
              marginBottom: "16px",
              textAlign: "center",
            }}
          >
            ✓ Table available for selected time!
          </div>
          <button
            disabled={submitting}
            onClick={handleBook}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#28a745",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              fontWeight: "600",
              fontSize: "1rem",
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "Confirming Booking..." : "Confirm Booking"}
          </button>
        </div>
      )}

      {available === false && (
        <div
          style={{
            color: "#721c24",
            backgroundColor: "#f8d7da",
            padding: "10px 12px",
            borderRadius: "6px",
            fontSize: "0.9rem",
            textAlign: "center",
          }}
        >
          No tables available at that time. Try a different time or date.
        </div>
      )}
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
  padding: "10px",
  borderRadius: "6px",
  border: "1px solid #ced4da",
  boxSizing: "border-box",
  fontSize: "0.95rem",
};