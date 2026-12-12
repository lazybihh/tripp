// Purpose: What each booking status means to a customer: label, colour, a plain explanation and the next step.
import { currencySymbol } from "./siteSettings.js";
const rupees = (n) => `${currencySymbol()}${Number(n || 0).toLocaleString("en-IN")}`;

export const STATUS_INFO = {
  "Awaiting payment": {
    tone: "warn", step: 1,
    explain: (b) => `Your trip is saved but not booked yet. Pay the advance of ${rupees(b.advanceAmount)} to send it to our team.`,
    next: ["Pay the advance to continue.", "Unpaid bookings can be cancelled any time at no charge."],
    action: "pay",
  },
  "Payment received": {
    tone: "info", step: 2,
    explain: () => "We received your payment and are checking your booking.",
    next: ["No action needed. Our team reviews bookings shortly."],
  },
  "Awaiting admin approval": {
    tone: "info", step: 3,
    explain: () => "Your advance is paid. Our team is checking availability for your dates before confirming.",
    next: ["We will confirm by email and in your account dashboard.", "If we cannot confirm your dates, your advance is refunded in full."],
  },
  Confirmed: {
    tone: "good", step: 4,
    explain: (b) => `Your trip to ${b.destination} is confirmed.${b.balanceDue > 0 ? ` The balance of ${rupees(b.balanceDue)} is due before you travel.` : " It is fully paid."}`,
    next: (b) => [b.balanceDue > 0 ? "Pay the balance before your travel date." : "Nothing left to pay.", "Check your pickup details, or message us from the booking chat."],
    action: (b) => (b.balanceDue > 0 ? "pay-balance" : ""),
  },
  Rejected: {
    tone: "bad", step: 0,
    explain: () => "We could not confirm this booking for the dates or options you chose.",
    next: ["Any payment you made will be refunded.", "You can plan the trip again with different dates."],
  },
  "Cancellation requested": {
    tone: "warn", step: 0,
    explain: () => "We received your cancellation request and are reviewing it.",
    next: ["We will update you by email and in your account dashboard soon.", "Your booking stays active until we confirm the cancellation."],
  },
  Cancelled: {
    tone: "bad", step: 0,
    explain: () => "This booking has been cancelled.",
    next: ["If you paid anything, you will see the refund status in Payments."],
  },
  "Refund pending": {
    tone: "warn", step: 0,
    explain: (b) => `Your refund of ${rupees(b.refund?.amount)} is being processed.`,
    next: ["Refunds go to your original payment method.", "It can take 5 to 7 working days after we process it."],
  },
  Refunded: {
    tone: "good", step: 0,
    explain: (b) => `${rupees(b.refund?.amount)} has been refunded to your original payment method.`,
    next: ["If it has not arrived after 7 working days, contact support from your account."],
  },
};
STATUS_INFO.Pending = STATUS_INFO["Awaiting admin approval"];

export const statusInfo = (booking) => {
  const info = STATUS_INFO[booking?.status] || STATUS_INFO.Confirmed;
  return {
    tone: info.tone, step: info.step,
    explain: info.explain(booking || {}),
    next: typeof info.next === "function" ? info.next(booking || {}) : info.next,
    action: typeof info.action === "function" ? info.action(booking || {}) : info.action || "",
  };
};

// the 4 happy-path steps shown as a progress bar
export const PROGRESS_STEPS = ["Pay advance", "Payment received", "Admin approval", "Confirmed"];

export const canCancel = (b) => ["Awaiting payment", "Payment received", "Awaiting admin approval", "Confirmed", "Pending"].includes(b?.status);
export const canRemove = (b) => ["Awaiting payment", "Rejected", "Cancelled", "Refunded"].includes(b?.status) && !(b.amountPaid > 0 && b.status !== "Refunded");
export const formatRupees = rupees;
