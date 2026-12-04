// Refunds. The administrator approves; the GATEWAY confirms. A refund only counts as done after the gateway says so.
// Safe to repeat: money already refunded (or pending) for a payment is never refunded again.
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { gateway } from "./paymentGateway.js";
import { setStatus, money } from "../utils/bookingStatus.js";
import { notifyBooking } from "./notify.js";
import { newId } from "../utils/ids.js";
import { HttpError } from "../middleware/errors.js";

const counted = (row) => row.type === "refund" && (row.status === "refunded" || row.status === "pending");

// Sends the refund to the gateway, newest paid payment first. Returns the booking's refund rows.
export async function startRefunds(booking, amount, adminId) {
  const rows = await Payment.find({ bookingId: booking.id });
  const paid = rows.filter((p) => p.type !== "refund" && p.status === "paid")
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt));
  const alreadyRefunded = rows.filter(counted).reduce((sum, r) => sum + r.amount, 0);
  let remaining = Math.max(0, amount - alreadyRefunded);
  for (const payment of paid) {
    if (remaining <= 0) break;
    const refundedOfThis = rows.filter((r) => counted(r) && r.gatewayPaymentId === payment.gatewayPaymentId).reduce((sum, r) => sum + r.amount, 0);
    const part = Math.min(payment.amount - refundedOfThis, remaining);
    if (part <= 0) continue;
    // write the row BEFORE calling the gateway, so a crash can never lead to a second refund of the same money
    const row = await Payment.create({
      id: newId("PAY"), bookingId: booking.id, customerId: booking.customerId, phone: booking.customerPhone, type: "refund",
      amount: part, status: "pending", gateway: payment.gateway, gatewayOrderId: payment.gatewayOrderId,
      gatewayPaymentId: payment.gatewayPaymentId, approvedBy: adminId || "",
    });
    try {
      const result = await gateway.refund({ paymentId: payment.gatewayPaymentId, amount: part });
      row.gatewayRefundId = result.refundId;
      if (result.status === "processed") { row.status = "refunded"; row.refundedAt = new Date(); }
      await row.save();
    } catch (error) {
      row.status = "failed";
      row.failureReason = String(error.message || "Refund failed").slice(0, 200);
      await row.save();
      throw new HttpError(502, `The payment gateway could not refund: ${error.message}`);
    }
    remaining -= part;
  }
  return Payment.find({ bookingId: booking.id, type: "refund" });
}

// Moves the booking to "Refunded" only when every refund row is confirmed by the gateway.
export async function finishRefundIfDone(booking) {
  const refunds = (await Payment.find({ bookingId: booking.id, type: "refund" })).filter((r) => r.status !== "failed");
  const target = Number(booking.refund?.amount) || 0;
  const done = refunds.filter((r) => r.status === "refunded").reduce((sum, r) => sum + r.amount, 0);
  if (refunds.length && refunds.every((r) => r.status === "refunded") && done >= target) {
    booking.refund = { ...(booking.refund || {}), status: "done", refundedAt: new Date().toISOString() };
    booking.paymentStatus = "Refunded";
    setStatus(booking, "Refunded", "system", "Refund confirmed by the payment gateway");
    await booking.save();
    await notifyBooking(booking, {
      title: `Refund processed (${booking.id})`,
      body: `${money(target)} has been refunded. It can take 5 to 7 working days to show in your account.`,
      key: `${booking.id}:refund-done`,
    });
    return true;
  }
  booking.refund = { ...(booking.refund || {}), status: "processing" };
  await booking.save();
  return false;
}

// Razorpay webhook: refund.processed / refund.failed
export async function settleRefundEvent(entity, failed) {
  const row = entity?.id ? (await Payment.find({ gatewayRefundId: entity.id }))[0] : null;
  if (!row || row.status === "refunded" && !failed) return;
  if (failed) {
    if (row.status === "refunded") return; // never turn a confirmed refund back
    row.status = "failed"; row.failureReason = "The gateway reported the refund failed";
    await row.save();
    const booking = await Booking.findOne({ id: row.bookingId });
    if (booking) { booking.refund = { ...(booking.refund || {}), status: "failed" }; await booking.save(); }
    return;
  }
  row.status = "refunded"; row.refundedAt = new Date();
  await row.save();
  const booking = await Booking.findOne({ id: row.bookingId });
  if (booking && booking.status === "Refund pending") await finishRefundIfDone(booking);
}
