// PAYMENTS                  mounted at /api/payments
//
//   GET  /api/payments/config                   which gateway the checkout should open (+ public key)
//   POST /api/payments/booking/:id/order        { type: "advance" | "balance" } -> start a payment, returns the gateway order
//   POST /api/payments/verify                   { orderId, paymentId, signature } -> the SERVER checks the gateway signature
//   POST /api/payments/failed                   { orderId, reason } -> the customer closed or failed the checkout
//   POST /api/payments/mock/complete            { orderId } development only (PAYMENT_PROVIDER=mock)
//   POST /api/payments/webhook                  Razorpay -> server (signed), settles payments even if the browser closed
//
// Only the server decides a payment worked: verify() and the webhook. The browser's word is never enough.
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { optionalBooker, ownsBooking } from "../middleware/customerAuth.js";
import { paymentLimit } from "../middleware/limits.js";
import { config } from "../config/env.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Settings from "../models/Settings.js";
import { gateway } from "../services/paymentGateway.js";
import { settlePayment } from "../services/paymentService.js";
import { settleRefundEvent } from "../services/refundService.js";
import { newId } from "../utils/ids.js";

export async function paymentConfig(req, res) {
  const settings = await Settings.findOne();
  res.json({
    provider: gateway.name,
    publicKey: gateway.publicKey(),
    advancePercent: settings?.advancePercent || config.advancePercent,
    currency: "INR",
  });
}

export async function createOrder(req, res) {
  const booking = await Booking.findOne({ id: req.params.id });
  if (!ownsBooking(req, booking)) throw new HttpError(404, "Booking not found.");
  const type = req.body?.type === "balance" ? "balance" : "advance";

  let amount;
  if (type === "advance") {
    if (booking.status !== "Awaiting payment") throw new HttpError(409, "This booking is not waiting for a payment.");
    amount = Number(booking.advanceAmount) || 0;
  } else {
    if (booking.status !== "Confirmed") throw new HttpError(409, "The balance can be paid once the booking is confirmed.");
    amount = Math.max(0, Math.round(Number(booking.totalBudget) - Number(booking.amountPaid || 0)));
  }
  if (amount <= 0) throw new HttpError(409, "Nothing is due for this booking.");

  // an older unpaid attempt for the same thing is replaced by this one
  for (const old of await Payment.find({ bookingId: booking.id, type, status: "created" })) {
    old.status = "failed"; old.failureReason = "Replaced by a new attempt"; await old.save();
  }
  let order;
  try {
    order = await gateway.createOrder({ amount, receipt: booking.id, notes: { bookingId: booking.id, type } });
  } catch (error) {
    console.error("Could not create payment order:", error.message);
    throw new HttpError(502, "We could not start the payment. Please try again in a moment.");
  }
  const payment = await Payment.create({
    id: newId("PAY"), bookingId: booking.id, customerId: booking.customerId || undefined, phone: booking.customerPhone,
    type, amount, gateway: gateway.name, gatewayOrderId: order.orderId, status: "created",
  });
  res.status(201).json({
    paymentId: payment.id, orderId: order.orderId, amount, currency: "INR", type,
    provider: gateway.name, publicKey: gateway.publicKey(),
    prefill: { name: booking.contact?.name, email: booking.contact?.email, contact: booking.customerPhone },
    description: `${type === "advance" ? "Advance for" : "Balance for"} ${booking.destination} (${booking.id})`,
  });
}

async function ownPaymentByOrder(req, orderId) {
  const payment = await Payment.findOne({ gatewayOrderId: String(orderId || "") });
  const booking = payment ? await Booking.findOne({ id: payment.bookingId }) : null;
  if (!payment || !ownsBooking(req, booking)) throw new HttpError(404, "Payment not found.");
  return payment;
}

export async function verifyPayment(req, res) {
  const { orderId, paymentId, signature } = req.body || {};
  const payment = await ownPaymentByOrder(req, orderId);
  if (!gateway.verify({ orderId, paymentId, signature })) {
    payment.status = payment.status === "paid" ? "paid" : "failed";
    payment.failureReason = payment.status === "paid" ? payment.failureReason : "Signature check failed";
    await payment.save();
    throw new HttpError(400, "We could not verify this payment. If money was deducted it will be refunded automatically.");
  }
  const { booking } = await settlePayment(payment, String(paymentId));
  res.json({ ok: true, booking });
}

export async function paymentFailed(req, res) {
  const payment = await ownPaymentByOrder(req, req.body?.orderId);
  if (payment.status === "created") {
    payment.status = "failed";
    payment.failureReason = String(req.body?.reason || "Payment not completed").slice(0, 200);
    await payment.save();
  }
  res.json({ ok: true });
}

// The fake checkout exists for local development only. It needs BOTH the mock provider and a loopback
// CLIENT_ORIGIN, so a deployment that forgot to set NODE_ENV=production (where the mock provider is the
// default) still cannot have payments marked as paid without money moving.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const mockPaymentsAllowed = () =>
  gateway.name === "mock" && !config.production && LOCAL_ORIGIN.test(config.clientOrigin);

export async function mockComplete(req, res) {
  if (!mockPaymentsAllowed()) throw new HttpError(404, "Not found");
  const payment = await ownPaymentByOrder(req, req.body?.orderId);
  if (payment.status === "paid") throw new HttpError(409, "Already paid.");
  res.json(gateway.completeCheckout(payment.gatewayOrderId));
}

// Razorpay calls this when a payment is captured, even if the customer closed the browser.
export async function webhook(req, res) {
  const raw = req.body instanceof Buffer ? req.body.toString("utf8") : "";
  if (!gateway.verifyWebhook(raw, req.get("x-razorpay-signature"))) throw new HttpError(400, "Bad signature.");
  let event;
  try { event = JSON.parse(raw); } catch { throw new HttpError(400, "Bad body."); }
  const entity = event?.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && entity?.order_id) {
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (payment) await settlePayment(payment, entity.id);
  }
  if (event.event === "refund.processed" || event.event === "refund.failed") {
    await settleRefundEvent(event?.payload?.refund?.entity, event.event === "refund.failed");
  }
  res.json({ ok: true });
}

const router = Router();
router.get("/config", wrap(paymentConfig));
router.post("/webhook", wrap(webhook)); // the raw body is read in server.js
router.post("/booking/:id/order", paymentLimit, optionalBooker, wrap(createOrder));
router.post("/verify", paymentLimit, optionalBooker, wrap(verifyPayment));
router.post("/failed", optionalBooker, wrap(paymentFailed));
router.post("/mock/complete", optionalBooker, wrap(mockComplete)); // 404 unless mockPaymentsAllowed()

export default router;
