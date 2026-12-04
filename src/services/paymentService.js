// Purpose: Advance and balance payments through the payment gateway (Razorpay, or the built-in test gateway in development).
// The browser only OPENS the gateway. The SERVER checks the gateway's signature and decides if the payment worked.
import { api } from "./api";

export const paymentService = {
  // BACKEND CALL: GET /api/payments/config  -> server/routes/paymentRoutes.js
  config: () => api("/payments/config"),
  // BACKEND CALL: POST /api/payments/booking/:id/order  -> start a payment: { type: "advance" | "balance" }
  createOrder: (bookingId, type = "advance") => api(`/payments/booking/${encodeURIComponent(bookingId)}/order`, { method: "POST", body: { type } }),
  // BACKEND CALL: POST /api/payments/verify  -> the server checks the gateway signature
  verify: (payload) => api("/payments/verify", { method: "POST", body: payload }),
  // BACKEND CALL: POST /api/payments/failed
  failed: (orderId, reason) => api("/payments/failed", { method: "POST", body: { orderId, reason } }).catch(() => null),
  // BACKEND CALL: POST /api/payments/mock/complete  (development gateway only)
  mockComplete: (orderId) => api("/payments/mock/complete", { method: "POST", body: { orderId } }),
};

let razorpayLoading = null;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoading) {
    razorpayLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => { razorpayLoading = null; reject(new Error("Could not load the payment window. Check your connection and try again.")); };
      document.head.appendChild(script);
    });
  }
  return razorpayLoading;
}

// Opens Razorpay's window for an order. Resolves with { orderId, paymentId, signature } or rejects if closed/failed.
export async function openRazorpay(order) {
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: order.publicKey,
      order_id: order.orderId,
      amount: Math.round(order.amount * 100),
      currency: order.currency,
      name: "Tripper",
      description: order.description,
      prefill: order.prefill,
      theme: { color: "#b28a3d" },
      handler: (response) => resolve({ orderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature }),
      modal: { ondismiss: () => reject(Object.assign(new Error("Payment window closed. You have not been charged."), { cancelled: true })) },
    });
    checkout.on("payment.failed", (response) => reject(new Error(response?.error?.description || "The payment failed. Please try again.")));
    checkout.open();
  });
}
