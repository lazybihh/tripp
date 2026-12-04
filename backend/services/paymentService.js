// What happens to a booking when money arrives. Used by the verify route AND the gateway webhook,
// so the result is the same whichever one reaches us first (and calling it twice is harmless).
import Booking from "../models/Booking.js";
import { setStatus, addHistory, money } from "../utils/bookingStatus.js";
import { notifyBooking } from "./notify.js";

const CLOSED = ["Rejected", "Cancelled", "Refund pending", "Refunded"];

export async function settlePayment(payment, gatewayPaymentId) {
  if (payment.status === "paid") return { booking: await Booking.findOne({ id: payment.bookingId }), alreadyPaid: true };
  const booking = await Booking.findOne({ id: payment.bookingId });
  if (!booking) throw new Error("Booking for this payment no longer exists.");

  payment.status = "paid";
  payment.gatewayPaymentId = gatewayPaymentId;
  payment.paidAt = new Date();
  await payment.save();

  booking.amountPaid = (Number(booking.amountPaid) || 0) + payment.amount;
  const total = Number(booking.totalBudget) || 0;
  booking.balanceDue = Math.max(0, total - booking.amountPaid);
  booking.paymentMethod = { provider: payment.gateway };
  booking.transactionId = gatewayPaymentId;

  if (payment.type === "advance" && booking.status === "Awaiting payment") {
    booking.paymentStatus = booking.balanceDue === 0 ? "Fully paid" : "Advance paid";
    addHistory(booking, "Payment received", "system", `${money(payment.amount)} paid`);
    setStatus(booking, "Awaiting admin approval", "system", "Waiting for our team to approve your booking");
    await booking.save();
    await notifyBooking(booking, {
      title: `Payment received for ${booking.id}`,
      body: `We received ${money(payment.amount)}. Our team will confirm your trip to ${booking.destination} shortly.`,
      key: `${booking.id}:paid:${payment.id}`,
    });
  } else if (CLOSED.includes(booking.status) || payment.type === "advance") {
    // money arrived for a booking that was closed (or a second payment for the same advance): it goes back to the customer
    const already = Number(booking.refund?.amount) || 0;
    const closed = CLOSED.includes(booking.status);
    booking.refund = { ...(booking.refund || {}), amount: closed ? booking.amountPaid : already + payment.amount, status: "pending", reason: "Late or duplicate payment" };
    booking.paymentStatus = "Refund pending";
    addHistory(booking, booking.status, "system", `${money(payment.amount)} received after the booking changed. It will be refunded.`);
    if (closed && booking.status !== "Refund pending") setStatus(booking, "Refund pending", "system", "Refund to be processed");
    await booking.save();
    await notifyBooking(booking, { title: `Payment for ${booking.id} will be refunded`, body: `${money(payment.amount)} arrived after the booking changed and will be refunded.`, key: `${booking.id}:late:${payment.id}` });
  } else {
    // balance payment
    booking.paymentStatus = booking.balanceDue === 0 ? "Fully paid" : "Advance paid";
    addHistory(booking, booking.status, "system", `Balance payment of ${money(payment.amount)} received`);
    await booking.save();
    await notifyBooking(booking, { title: `Payment received for ${booking.id}`, body: `We received ${money(payment.amount)}.${booking.balanceDue === 0 ? " Your trip is fully paid." : ""}`, key: `${booking.id}:paid:${payment.id}` });
  }
  return { booking, alreadyPaid: false };
}
