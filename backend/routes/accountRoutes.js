// CUSTOMER DASHBOARD DATA    mounted at /api/account   (all need a logged-in customer)
//
//   GET  /api/account/summary          overview: counts, next trip, money due, latest notifications
//   GET  /api/account/payments         payment history + bookings with a balance due
//   GET  /api/account/notifications    all notifications     POST /notifications/read  mark them read
//   GET  /api/account/support          my questions          POST /support  ask a question
//   Admin (Admin > Support):
//   GET  /api/account/admin/support    all questions         POST /admin/support/:id/reply  { text }
//   GET  /api/account/admin/notifications?bookingId=   what was sent to customers, with the email status (sent | failed | skipped)
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { requireCustomer } from "../middleware/customerAuth.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import SupportTicket from "../models/SupportTicket.js";
import WishlistItem from "../models/WishlistItem.js";
import { requireText } from "../utils/validate.js";
import { newId } from "../utils/ids.js";

const byNewest = (field) => (a, b) => String(b[field] || "").localeCompare(String(a[field] || ""));
const OPEN = ["Awaiting payment", "Payment received", "Awaiting admin approval", "Confirmed", "Cancellation requested", "Refund pending", "Pending"];

export async function summary(req, res) {
  const id = req.customer.id;
  const bookings = await Booking.find({ customerId: id });
  const counts = {};
  for (const b of bookings) counts[b.status] = (counts[b.status] || 0) + 1;
  const today = new Date().toISOString().slice(0, 10);
  const nextTrip = bookings
    .filter((b) => b.status === "Confirmed" && String(b.date || "") >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0] || null;
  const balanceDue = bookings.filter((b) => b.status === "Confirmed").reduce((sum, b) => sum + (Number(b.balanceDue) || 0), 0);
  const notifications = (await Notification.find({ customerId: id })).sort(byNewest("createdAt"));
  res.json({
    totalBookings: bookings.length,
    activeBookings: bookings.filter((b) => OPEN.includes(b.status)).length,
    counts,
    awaitingPayment: bookings.filter((b) => b.status === "Awaiting payment").map((b) => ({ id: b.id, destination: b.destination, advanceAmount: b.advanceAmount })),
    nextTrip,
    balanceDue,
    unreadNotifications: notifications.filter((n) => !n.read).length,
    notifications: notifications.slice(0, 5),
    wishlistCount: await WishlistItem.countDocuments({ customerId: id }),
  });
}

export async function payments(req, res) {
  const id = req.customer.id;
  const list = (await Payment.find({ customerId: id })).filter((p) => p.status !== "created").sort(byNewest("createdAt"));
  const bookings = await Booking.find({ customerId: id });
  const outstanding = bookings
    .filter((b) => b.status === "Confirmed" && (Number(b.balanceDue) || 0) > 0)
    .map((b) => ({ bookingId: b.id, destination: b.destination, total: b.totalBudget, paid: b.amountPaid || 0, balanceDue: b.balanceDue, date: b.date }));
  const refundRows = bookings
    .filter((b) => b.refund && b.refund.amount)
    .map((b) => ({ bookingId: b.id, destination: b.destination, amount: b.refund.amount, status: b.refund.status || "pending" }));
  const pendingRefunds = refundRows.filter((r) => r.status === "pending");
  res.json({ payments: list, outstanding, pendingRefunds, refunds: refundRows });
}

export async function listNotifications(req, res) {
  res.json((await Notification.find({ customerId: req.customer.id })).sort(byNewest("createdAt")).slice(0, 100));
}

export async function markNotificationsRead(req, res) {
  for (const n of await Notification.find({ customerId: req.customer.id, read: false })) { n.read = true; await n.save(); }
  res.json({ ok: true });
}

export async function listTickets(req, res) {
  res.json((await SupportTicket.find({ customerId: req.customer.id })).sort(byNewest("createdAt")));
}

export async function createTicket(req, res) {
  const bookingId = String(req.body?.bookingId || "").trim();
  if (bookingId && !(await Booking.findOne({ id: bookingId, customerId: req.customer.id }))) throw new HttpError(404, "Booking not found.");
  const ticket = await SupportTicket.create({
    id: newId("SP"), customerId: req.customer.id, customerName: req.customer.name, bookingId,
    subject: requireText(req.body?.subject, "Subject", { max: 120 }),
    message: requireText(req.body?.message, "Message", { min: 5, max: 2000 }),
  });
  res.status(201).json(ticket);
}

export async function adminListTickets(req, res) {
  res.json((await SupportTicket.find({})).sort(byNewest("createdAt")));
}

export async function adminReply(req, res) {
  const ticket = await SupportTicket.findOne({ id: req.params.id });
  if (!ticket) throw new HttpError(404, "This record no longer exists.");
  ticket.replies = [...(ticket.replies || []), { from: "admin", text: requireText(req.body?.text, "Reply", { max: 2000 }), at: new Date() }];
  ticket.status = req.body?.close ? "Closed" : "Answered";
  await ticket.save();
  res.json(ticket);
}

// read-only: lets the admin see whether an email or SMS reached the customer (the result is recorded by services/notify.js)
export async function adminListNotifications(req, res) {
  const bookingId = String(req.query?.bookingId || "").trim();
  const filter = bookingId ? { bookingId } : {};
  const limit = Math.min(Math.max(Number(req.query?.limit) || 100, 1), 300);
  res.json((await Notification.find(filter)).sort(byNewest("createdAt")).slice(0, limit));
}

const router = Router();
router.get("/admin/notifications", adminOnly, wrap(adminListNotifications));
router.get("/admin/support", adminOnly, wrap(adminListTickets));
router.post("/admin/support/:id/reply", adminOnly, wrap(adminReply));
router.use(requireCustomer);
router.get("/summary", wrap(summary));
router.get("/payments", wrap(payments));
router.get("/notifications", wrap(listNotifications));
router.post("/notifications/read", wrap(markNotificationsRead));
router.get("/support", wrap(listTickets));
router.post("/support", wrap(createTicket));

export default router;
