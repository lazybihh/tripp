// The payment gateway. PAYMENT_PROVIDER in .env picks it:
//   razorpay  real payments (Orders API + signature check + webhook)
//   mock      development only: a fake checkout that goes through the SAME verify step
// The browser never decides that a payment worked: only verify() / the webhook can.
import crypto from "node:crypto";
import { config } from "../config/env.js";

const hmac = (secret, text) => crypto.createHmac("sha256", secret).update(text).digest("hex");
const same = (a, b) => {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const razorpay = {
  name: "razorpay",
  publicKey: () => config.razorpayKeyId,
  async createOrder({ amount, receipt, notes }) {
    const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Math.round(amount * 100), currency: "INR", receipt, notes }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.description || `Payment gateway error (${response.status})`);
    return { orderId: data.id };
  },
  verify({ orderId, paymentId, signature }) {
    return same(hmac(config.razorpayKeySecret, `${orderId}|${paymentId}`), signature);
  },
  verifyWebhook(rawBody, signature) {
    return Boolean(config.razorpayWebhookSecret) && same(hmac(config.razorpayWebhookSecret, rawBody), signature);
  },
  async refund({ paymentId, amount }) {
    const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString("base64");
    const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/refund`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Math.round(amount * 100) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.description || `Refund failed (${response.status})`);
    // "processed" = money sent; otherwise it is still pending and the refund.processed webhook will confirm it
    return { refundId: data.id, status: data.status === "processed" ? "processed" : "pending" };
  },
};

const mock = {
  name: "mock",
  publicKey: () => "mock",
  async createOrder() {
    return { orderId: `mock_order_${crypto.randomBytes(8).toString("hex")}` };
  },
  verify({ orderId, paymentId, signature }) {
    return same(hmac(config.jwtSecret, `${orderId}|${paymentId}`), signature);
  },
  verifyWebhook: () => false,
  // what the fake checkout page calls instead of a bank
  completeCheckout(orderId) {
    const paymentId = `mock_pay_${crypto.randomBytes(8).toString("hex")}`;
    return { paymentId, signature: hmac(config.jwtSecret, `${orderId}|${paymentId}`) };
  },
  async refund() {
    return { refundId: `mock_refund_${crypto.randomBytes(6).toString("hex")}`, status: "processed" };
  },
};

export { razorpay as razorpayGateway };
export const gateway = config.paymentProvider === "razorpay" ? razorpay : mock;
