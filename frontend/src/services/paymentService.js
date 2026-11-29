import api from "./api";

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
const MOCK_ORDER_PREFIX = "order_mock_";

/**
 * Load Razorpay Checkout SDK.
 */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT}"]`
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

/* ------------------------------------------------------------------ */
/* Razorpay                                                            */
/* ------------------------------------------------------------------ */

export const createPayment = async (orderId) => {
  const response = await api.post("/payments/create", {
    orderId: Number(orderId),
  });
  return response.data;
};

export const verifyPayment = async (data) => {
  const response = await api.post("/payments/verify", {
    razorpayOrderId: data.razorpayOrderId,
    razorpayPaymentId: data.razorpayPaymentId,
    razorpaySignature: data.razorpaySignature,
  });
  return response.data;
};

/**
 * Pay for an existing order with Razorpay.
 * - Mock mode (backend razorpay.mock=true): no popup, simulated success.
 * - Real mode: opens Razorpay Checkout.
 * Resolves only after the backend verifies the payment.
 */
export async function payForOrder(orderId, user = {}) {
  const payment = await createPayment(orderId);

  if (
    !payment.razorpayOrderId ||
    !payment.keyId ||
    payment.amount == null ||
    !payment.currency
  ) {
    throw new Error("Invalid payment response from the server.");
  }

  // ---- Mock mode: skip Razorpay entirely ----
  if (payment.razorpayOrderId.startsWith(MOCK_ORDER_PREFIX)) {
    const ok = window.confirm(
      `Demo payment of ₹${(payment.amount / 100).toFixed(2)}\n\nPress OK to simulate a successful payment.`
    );
    if (!ok) {
      throw new Error("Payment cancelled.");
    }

    return verifyPayment({
      razorpayOrderId: payment.razorpayOrderId,
      razorpayPaymentId: `pay_mock_${Date.now()}`,
      razorpaySignature: "mock_signature",
    });
  }

  // ---- Real Razorpay Checkout ----
  const loaded = await loadRazorpayScript();

  if (!loaded) {
    throw new Error("Could not load Razorpay. Check your internet connection.");
  }

  return new Promise((resolve, reject) => {
    let completed = false;

    const fail = (error) => {
      if (completed) return;
      completed = true;
      reject(error);
    };

    const options = {
      key: payment.keyId,
      amount: payment.amount,
      currency: payment.currency,

      name: "Sai Ram Krishna Restaurant",
      description: `Order #${orderId}`,
      order_id: payment.razorpayOrderId,

      prefill: {
        name: user?.name || "",
        email: user?.email || "",
        contact: user?.phone || user?.mobile || "",
      },

      theme: {
        color: "#d97706",
      },

      handler: async (response) => {
        if (completed) return;

        try {
          const result = await verifyPayment({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          completed = true;
          resolve(result);
        } catch (error) {
          fail(error);
        }
      },

      modal: {
        ondismiss: () => {
          fail(new Error("Payment cancelled."));
        },
      },
    };

    try {
      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        fail(new Error(response.error?.description || "Payment failed."));
      });

      razorpay.open();
    } catch (error) {
      fail(error);
    }
  });
}

/* ------------------------------------------------------------------ */
/* UPI QR (customer)                                                   */
/* ------------------------------------------------------------------ */

/** Returns { paymentId, orderId, amount, currency, upiId, payeeName, upiUrl } */
export const startUpiPayment = async (orderId) => {
  const response = await api.post("/payments/upi/start", {
    orderId: Number(orderId),
  });
  return response.data;
};

/** Customer typed the UPI transaction id. Payment then waits for admin confirmation. */
export const submitUpiReference = async ({ paymentId, upiReference }) => {
  const response = await api.post("/payments/upi/submit", {
    paymentId,
    upiReference,
  });
  return response.data;
};

/** Payments for one order (customers only see their own). */
export const getPaymentsForOrder = async (orderId) => {
  const response = await api.get(`/payments/order/${orderId}`);
  return Array.isArray(response.data) ? response.data : [];
};

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

export const getAllPayments = async () => {
  const response = await api.get("/payments/admin");
  return Array.isArray(response.data) ? response.data : [];
};

export const confirmPayment = async (paymentId) => {
  const response = await api.post(`/payments/admin/${paymentId}/confirm`);
  return response.data;
};

export const rejectPayment = async (paymentId) => {
  const response = await api.post(`/payments/admin/${paymentId}/reject`);
  return response.data;
};