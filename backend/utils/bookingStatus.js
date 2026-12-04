// The life of a booking. One list of statuses, what each means to the customer, and which moves are allowed.
export const BOOKING_STATUSES = [
  "Awaiting payment", "Payment received", "Awaiting admin approval", "Confirmed", "Rejected",
  "Cancellation requested", "Cancelled", "Refund pending", "Refunded", "Pending",
];

// old bookings used "Pending"; treat it as awaiting approval
export const PAYMENT_STATUSES = ["Unpaid", "Advance paid", "Fully paid", "Refund pending", "Refunded"];

// what admin may do from each status
export const ADMIN_TRANSITIONS = {
  approve: { from: ["Awaiting admin approval", "Payment received", "Pending"], to: "Confirmed" },
  reject: { from: ["Awaiting admin approval", "Payment received", "Pending"], to: "Rejected" },
  "approve-cancellation": { from: ["Cancellation requested"], to: "Cancelled" },
  "reject-cancellation": { from: ["Cancellation requested"], to: "Confirmed" },
  "mark-refunded": { from: ["Refund pending"], to: "Refunded" },
};

export function addHistory(booking, status, by, note = "") {
  const history = Array.isArray(booking.statusHistory) ? [...booking.statusHistory] : [];
  history.push({ status, at: new Date().toISOString(), by, note: String(note || "").slice(0, 300) });
  booking.statusHistory = history;
}

export function setStatus(booking, status, by, note) {
  booking.status = status;
  addHistory(booking, status, by, note);
}

export const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

// advance = share of the trip price paid at booking (whole rupees, never above the total)
export function advanceFor(total, percent) {
  const t = Math.max(0, Math.round(Number(total) || 0));
  if (!t) return 0;
  return Math.min(t, Math.max(1, Math.ceil((t * Number(percent || 30)) / 100)));
}
