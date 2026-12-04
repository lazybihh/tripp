// ADMIN DASHBOARD           mounted at /api/admin
//
//   POST /api/admin/login            { email, password } -> sets the admin cookie
//   POST /api/admin/logout
//   GET  /api/admin/me               who is logged in as admin? (401 if nobody)
//   POST /api/admin/password         { current, next } change my own password
//   GET  /api/admin/users            all administrators (owner only)
//   POST /api/admin/users            { name, email, password, role } add an administrator (owner only)
//   PATCH /api/admin/users/:id       { status } activate / deactivate (owner only)
//   GET  /api/admin/stats            Admin > Dashboard -> the numbers and the 5 newest bookings
//
// React side: frontend/src/services/adminService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import bcrypt from "bcryptjs";
import { HttpError } from "../middleware/errors.js";
import { adminOnly, ownerOnly, signAdminIn, signAdminOut } from "../middleware/adminAuth.js";
import { authLimit } from "../middleware/limits.js";
import Admin from "../models/Admin.js";
import { passwordProblem } from "../services/adminSeed.js";
import { requireText, isEmail } from "../utils/validate.js";
import { newId } from "../utils/ids.js";
import Booking from "../models/Booking.js";
import Customer from "../models/Customer.js";
import Destination from "../models/Destination.js";
import Message from "../models/Message.js";
import Review from "../models/Review.js";
import Trip from "../models/Trip.js";



// ---- Inline controller logic: adminController ----
// ADMIN DASHBOARD NUMBERS
export async function getStats(req, res) {
  const [bookings, pendingBookings, customers, trips, pendingReviews, unreadMessages, recentBookings, destinations, revenueRows] = await Promise.all([
    Booking.countDocuments(),
    Booking.countDocuments({ status: "Pending" }),
    Customer.countDocuments(),
    Trip.countDocuments(),
    Review.countDocuments({ status: "Pending" }),
    Message.countDocuments({ status: "Unread" }),
    Booking.find().sort({ bookedAt: -1 }).limit(5),
    Destination.find({}, "published"),
    // revenue is the money actually collected (advance + balance), not the quoted trip price
    Booking.aggregate([
      { $match: { status: { $nin: ["Cancelled", "Refunded"] } } },
      { $group: { _id: null, total: { $sum: "$amountPaid" } } },
    ]),
  ]);
  const publishedDestinations = destinations.filter((d) => d.published).length;
  const revenue = revenueRows[0]?.total || 0;

  res.json({
    destinations: destinations.length,
    publishedDestinations: publishedDestinations,
    trips: trips,
    bookings: bookings,
    pendingBookings: pendingBookings,
    customers: customers,
    revenue: revenue,
    pendingReviews: pendingReviews,
    unreadMessages: unreadMessages,
    recentBookings: recentBookings,
  });
}


// A fixed hash so a wrong email takes as long to answer as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function login(req, res) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const admin = email ? await Admin.findOne({ email }) : null;
  const good = await bcrypt.compare(password, admin?.passwordHash || DUMMY_HASH);
  if (!admin || !good || admin.status !== "Active") throw new HttpError(401, "Wrong email or password.");
  admin.lastLoginAt = new Date();
  await admin.save();
  signAdminIn(res, admin);
  res.json({ admin });
}

export async function logout(req, res) {
  signAdminOut(res);
  res.json({ ok: true });
}

export async function me(req, res) {
  res.json({ admin: req.admin });
}

export async function changePassword(req, res) {
  const { current, next } = req.body || {};
  if (!(await bcrypt.compare(String(current || ""), req.admin.passwordHash))) throw new HttpError(400, "Your current password is not correct.");
  const problem = passwordProblem(next);
  if (problem) throw new HttpError(400, problem);
  req.admin.passwordHash = await bcrypt.hash(String(next), 12);
  await req.admin.save();
  res.json({ ok: true });
}

export async function listAdmins(req, res) {
  res.json((await Admin.find({})).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))));
}

export async function createAdmin(req, res) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  const problem = passwordProblem(req.body?.password);
  if (problem) throw new HttpError(400, problem);
  if (await Admin.findOne({ email })) throw new HttpError(409, "An administrator with this email already exists.");
  const admin = await Admin.create({
    id: newId("AD"), name: requireText(req.body?.name, "Name", { max: 80 }), email,
    passwordHash: await bcrypt.hash(String(req.body.password), 12),
    role: req.body?.role === "owner" ? "owner" : "admin", createdBy: req.admin.id,
  });
  res.status(201).json(admin);
}

export async function setAdminStatus(req, res) {
  const admin = await Admin.findOne({ id: req.params.id });
  if (!admin) throw new HttpError(404, "Administrator not found.");
  if (admin.id === req.admin.id) throw new HttpError(400, "You cannot change your own status.");
  if (!["Active", "Inactive"].includes(req.body?.status)) throw new HttpError(400, "Status must be Active or Inactive.");
  admin.status = req.body.status;
  await admin.save();
  res.json(admin);
}

const router = Router();

router.post("/login", authLimit, wrap(login));
router.post("/logout", wrap(logout));
router.get("/me", adminOnly, wrap(me));
router.post("/password", adminOnly, wrap(changePassword));
router.get("/users", adminOnly, ownerOnly, wrap(listAdmins));
router.post("/users", adminOnly, ownerOnly, wrap(createAdmin));
router.patch("/users/:id", adminOnly, ownerOnly, wrap(setAdminStatus));
router.get("/stats", adminOnly, wrap(getStats));

export default router;
