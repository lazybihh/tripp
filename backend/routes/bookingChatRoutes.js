// BOOKING CHAT              mounted at /api/booking-chat
//
//   Customer (needs login, only for their OWN bookings):
//   GET  /api/booking-chat/mine/unread        { [bookingId]: number of unread admin messages }
//   GET  /api/booking-chat/mine/:bookingId    messages (marks the admin's messages as read)
//   POST /api/booking-chat/mine/:bookingId    { text }
//
//   Admin (Admin > Bookings):
//   GET  /api/booking-chat/admin/unread       { [bookingId]: number of unread customer messages }
//   GET  /api/booking-chat/admin/:bookingId   messages (marks the customer's messages as read)
//   POST /api/booking-chat/admin/:bookingId   { text }
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { requireCustomer } from "../middleware/customerAuth.js";
import { adminOnly } from "../middleware/adminAuth.js";
import { chatLimit } from "../middleware/limits.js";
import Booking from "../models/Booking.js";
import BookingMessage from "../models/BookingMessage.js";
import { HttpError } from "../middleware/errors.js";
import { requireText } from "../utils/validate.js";
import { newId } from "../utils/ids.js";



// ---- Inline controller logic: bookingChatController ----
// BOOKING CHAT: customer <-> admin conversation about one booking.
async function ownBooking(req) {
  const booking = await Booking.findOne({ id: req.params.bookingId, customerId: req.customer.id });
  if (!booking) throw new HttpError(404, "Booking not found.");
  return booking;
}

async function unreadCounts(match) {
  const rows = await BookingMessage.aggregate([
    { $match: match },
    { $group: { _id: "$bookingId", count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id, row.count]));
}

// ---------- CUSTOMER ----------
export async function unreadForCustomer(req, res) {
  res.json(await unreadCounts({ customerId: req.customer.id, sender: "admin", readByCustomer: false }));
}

export async function listForCustomer(req, res) {
  await ownBooking(req);
  await BookingMessage.updateMany(
    { bookingId: req.params.bookingId, sender: "admin", readByCustomer: false },
    { $set: { readByCustomer: true } }
  );
  res.json(await BookingMessage.find({ bookingId: req.params.bookingId }).sort({ createdAt: 1 }).limit(500));
}

export async function sendFromCustomer(req, res) {
  await ownBooking(req);
  const message = await BookingMessage.create({
    id: newId("BM"),
    bookingId: req.params.bookingId,
    customerId: req.customer.id,
    sender: "customer",
    senderName: req.customer.name,
    text: requireText(req.body?.text, "Message", { max: 2000 }),
    readByCustomer: true,
  });
  res.status(201).json(message);
}

// ---------- ADMIN ----------
export async function unreadForAdmin(req, res) {
  res.json(await unreadCounts({ sender: "customer", readByAdmin: false }));
}

export async function listForAdmin(req, res) {
  await BookingMessage.updateMany(
    { bookingId: req.params.bookingId, sender: "customer", readByAdmin: false },
    { $set: { readByAdmin: true } }
  );
  res.json(await BookingMessage.find({ bookingId: req.params.bookingId }).sort({ createdAt: 1 }).limit(500));
}

export async function sendFromAdmin(req, res) {
  const booking = await Booking.findOne({ id: req.params.bookingId });
  if (!booking) throw new HttpError(404, "Booking not found.");
  if (!booking.customerId) throw new HttpError(400, "This booking was made by a guest, so it has no chat.");
  const message = await BookingMessage.create({
    id: newId("BM"),
    bookingId: booking.id,
    customerId: booking.customerId,
    sender: "admin",
    senderName: "Trip team",
    text: requireText(req.body?.text, "Message", { max: 2000 }),
    readByAdmin: true,
  });
  res.status(201).json(message);
}


const router = Router();

router.get("/mine/unread", requireCustomer, wrap(unreadForCustomer));
router.get("/mine/:bookingId", requireCustomer, wrap(listForCustomer));
router.post("/mine/:bookingId", requireCustomer, chatLimit, wrap(sendFromCustomer));

router.get("/admin/unread", adminOnly, wrap(unreadForAdmin));
router.get("/admin/:bookingId", adminOnly, wrap(listForAdmin));
router.post("/admin/:bookingId", adminOnly, chatLimit, wrap(sendFromAdmin));

export default router;
