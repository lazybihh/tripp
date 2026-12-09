// CUSTOMER ACCOUNTS (phone + OTP)   mounted at /api/auth
//
//   POST  /api/auth/otp/send            { phone, purpose }   purpose: login | register | guest | phone-change
//   POST  /api/auth/otp/verify          { phone, purpose, code }
//                                       login        -> logs in, returns the customer
//                                       register     -> proves the phone (then call /register)
//                                       guest        -> proves the phone for guest checkout
//                                       phone-change -> saves the new number (must be logged in)
//   POST  /api/auth/register            { name, email }  (after a verified "register" phone) -> create account + log in
//   POST  /api/auth/guest-signup        { name, email, phone }  (after a verified "guest" phone at checkout)
//                                       -> create account + log in, so a guest gets a dashboard at once
//   POST  /api/auth/logout
//   GET   /api/auth/me                  who is logged in? (401 if nobody)
//   PATCH /api/auth/me                  { name, email }
//   POST  /api/auth/login               old email + password accounts only (the site no longer shows this)
//
// React side: frontend/src/services/authService.js
import { Router } from "express";
import bcrypt from "bcryptjs";
import { wrap, HttpError } from "../middleware/errors.js";
import { authLimit, otpLimit } from "../middleware/limits.js";
import {
  requireCustomer, signIn, signOut, setPhoneProof, clearPhoneProof, freshVerifiedPhone, optionalCustomer,
} from "../middleware/customerAuth.js";
import Customer from "../models/Customer.js";
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js";
import Payment from "../models/Payment.js";
import { requireText, isEmail } from "../utils/validate.js";
import { newId } from "../utils/ids.js";
import { normalizePhone, isValidIndianMobile } from "../utils/phone.js";
import { sendOtp, verifyOtp } from "../services/otpService.js";

const PURPOSES = ["login", "register", "guest", "phone-change"];

function cleanPhone(value) {
  const phone = normalizePhone(value);
  if (!phone) throw new HttpError(400, "Enter a valid mobile number.");
  if (phone.startsWith("+91") && !isValidIndianMobile(phone)) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number.");
  return phone;
}

// Bookings made as a guest with this (now verified) number move into the account.
export async function claimGuestBookings(customer) {
  if (!customer.phone) return 0;
  const guestBookings = await Booking.find({ customerPhone: customer.phone, customerId: { $in: [null, ""] } });
  let claimed = 0;
  for (const booking of guestBookings) {
    if (booking.customerId) continue;
    booking.customerId = customer.id;
    // keep the details typed at checkout when the account still has no name or email
    if (customer.name) booking.customerName = customer.name;
    if (customer.email) booking.customerEmail = customer.email;
    await booking.save();
    claimed += 1;
  }
  const notes = await Notification.find({ phone: customer.phone, customerId: { $in: [null, ""] } });
  for (const note of notes) { note.customerId = customer.id; await note.save(); }
  // Payments made as a guest move with their booking, otherwise the account's payment history stays empty.
  const bookingIds = guestBookings.map((booking) => booking.id);
  if (bookingIds.length) {
    const guestPayments = await Payment.find({ bookingId: { $in: bookingIds }, customerId: { $in: [null, ""] } });
    for (const payment of guestPayments) { payment.customerId = customer.id; await payment.save(); }
  }
  return claimed;
}

// ---------- SEND A CODE ----------
export async function sendCode(req, res) {
  const purpose = String(req.body?.purpose || "");
  if (!PURPOSES.includes(purpose)) throw new HttpError(400, "Unknown verification type.");
  const phone = cleanPhone(req.body?.phone);

  if (purpose === "login") {
    const customer = await Customer.findOne({ phone });
    if (!customer) throw new HttpError(404, "No account uses this number. Please register first.");
    if (customer.status === "Inactive") throw new HttpError(403, "This account has been deactivated.");
  }
  if (purpose === "register" && await Customer.findOne({ phone })) {
    throw new HttpError(409, "This number already has an account. Please log in instead.");
  }
  if (purpose === "phone-change") {
    if (!req.customer) throw new HttpError(401, "Please log in.");
    const owner = await Customer.findOne({ phone });
    if (owner && owner.id !== req.customer.id) throw new HttpError(409, "This number belongs to another account.");
    if (owner) throw new HttpError(400, "This is already your number.");
  }
  const result = await sendOtp(phone, purpose);
  res.json({ ok: true, phone, ...result });
}

// ---------- CHECK A CODE ----------
export async function verifyCode(req, res) {
  const purpose = String(req.body?.purpose || "");
  if (!PURPOSES.includes(purpose)) throw new HttpError(400, "Unknown verification type.");
  const phone = cleanPhone(req.body?.phone);
  if (purpose === "phone-change" && !req.customer) throw new HttpError(401, "Please log in.");
  await verifyOtp(phone, purpose, req.body?.code);

  if (purpose === "login") {
    const customer = await Customer.findOne({ phone });
    if (!customer) throw new HttpError(404, "No account uses this number. Please register first.");
    if (customer.status === "Inactive") throw new HttpError(403, "This account has been deactivated.");
    customer.phoneVerified = true;
    customer.phoneVerifiedAt = new Date();
    customer.lastLoginAt = new Date();
    await customer.save();
    await claimGuestBookings(customer);
    signIn(res, customer);
    return res.json({ verified: true, customer });
  }
  if (purpose === "phone-change") {
    const owner = await Customer.findOne({ phone });
    if (owner && owner.id !== req.customer.id) throw new HttpError(409, "This number belongs to another account.");
    req.customer.phone = phone;
    req.customer.phoneVerified = true;
    req.customer.phoneVerifiedAt = new Date();
    await req.customer.save();
    await claimGuestBookings(req.customer);
    return res.json({ verified: true, customer: req.customer });
  }
  // register / guest: remember that this browser proved the number
  setPhoneProof(res, phone, purpose);
  res.json({ verified: true, phone });
}

// ---------- REGISTER (after the phone was verified) ----------
export async function register(req, res) {
  const phone = cleanPhone(req.body?.phone);
  // a number verified in the last 30 minutes (for registering OR for guest checkout) is enough: no second code
  if (freshVerifiedPhone(req, "register") !== phone && freshVerifiedPhone(req, "guest") !== phone) {
    throw new HttpError(403, "Please verify your mobile number first.");
  }
  const name = requireText(req.body?.name, "Name", { max: 80 });
  if (!isEmail(req.body?.email)) throw new HttpError(400, "Enter a valid email address.");
  const email = req.body.email.trim().toLowerCase();
  if (await Customer.findOne({ phone })) throw new HttpError(409, "This number already has an account. Please log in instead.");
  if (await Customer.findOne({ email })) throw new HttpError(409, "An account with this email already exists.");

  const customer = await Customer.create({
    id: newId("CU"), name, email, phone, phoneVerified: true, phoneVerifiedAt: new Date(), lastLoginAt: new Date(),
  });
  clearPhoneProof(res);
  await claimGuestBookings(customer);
  signIn(res, customer);
  res.status(201).json(customer);
}

// ---------- GUEST CHECKOUT: CREATE THE ACCOUNT AT ONCE ----------
// A guest proved the number with an OTP on the payment page. That proof is also enough to make the account,
// using the name and email typed in the same verify step. The browser is logged in, so the guest lands on a dashboard.
export async function guestSignup(req, res) {
  const phone = cleanPhone(req.body?.phone || freshVerifiedPhone(req, "guest"));
  if (freshVerifiedPhone(req, "guest") !== phone) throw new HttpError(403, "Please verify your mobile number first.");

  // the number already has an account: the code proved who owns it, so log that account in
  let customer = await Customer.findOne({ phone });
  if (customer) {
    if (customer.status === "Inactive") throw new HttpError(403, "This account has been deactivated.");
    customer.phoneVerified = true;
    customer.phoneVerifiedAt = new Date();
    customer.lastLoginAt = new Date();
    await customer.save();
    clearPhoneProof(res);
    await claimGuestBookings(customer);
    signIn(res, customer);
    return res.json({ customer, created: false });
  }

  // The name and email typed in the verify step describe the account (the person can change them later).
  const name = requireText(req.body?.name, "Name", { max: 80 });
  if (!isEmail(req.body?.email)) throw new HttpError(400, "Enter a valid email address.");
  const email = req.body.email.trim().toLowerCase();
  if (await Customer.findOne({ email })) {
    throw new HttpError(409, "An account already uses this email. Please log in with your mobile number instead.");
  }

  customer = await Customer.create({
    id: newId("CU"), name, email, phone, phoneVerified: true, phoneVerifiedAt: new Date(), lastLoginAt: new Date(),
  });
  clearPhoneProof(res);
  await claimGuestBookings(customer);
  signIn(res, customer);
  res.status(201).json({ customer, created: true });
}

// ---------- OLD EMAIL + PASSWORD LOGIN (existing accounts only) ----------
export async function loginWithPassword(req, res) {
  // Customers log in with phone + OTP. This route only exists for very old accounts and is OFF unless
  // LEGACY_PASSWORD_LOGIN=true is set.
  if (process.env.LEGACY_PASSWORD_LOGIN !== "true") throw new HttpError(404, "Not found");
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const customer = await Customer.findOne({ email });
  let ok = false;
  if (customer && customer.passwordHash) ok = await bcrypt.compare(password, customer.passwordHash);
  if (!ok) throw new HttpError(401, "Wrong email or password.");
  if (customer.status === "Inactive") throw new HttpError(403, "This account has been deactivated.");
  signIn(res, customer);
  res.json(customer);
}

export function logout(req, res) {
  signOut(res);
  clearPhoneProof(res);
  res.json({ ok: true });
}

export function me(req, res) {
  res.json(req.customer);
}

// the phone is changed only through OTP (/otp/verify with purpose phone-change)
export async function updateMe(req, res) {
  // name and email are optional, so a phone-only account can add one or both at any time
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name) req.customer.name = requireText(name, "Name", { max: 80 });
  }
  if (req.body?.email !== undefined) {
    const email = String(req.body.email).trim().toLowerCase();
    if (email && email !== req.customer.email) {
      if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
      if (await Customer.findOne({ email, id: { $ne: req.customer.id } })) {
        throw new HttpError(409, "An account with this email already exists.");
      }
      req.customer.email = email;
    }
  }
  await req.customer.save();
  res.json(req.customer);
}

const router = Router();

router.post("/otp/send", otpLimit, optionalCustomer, wrap(sendCode));
router.post("/otp/verify", otpLimit, optionalCustomer, wrap(verifyCode));
router.post("/register", authLimit, wrap(register));
router.post("/guest-signup", authLimit, wrap(guestSignup));
router.post("/login", authLimit, wrap(loginWithPassword));
router.post("/logout", logout);
router.get("/me", requireCustomer, me);
router.patch("/me", requireCustomer, wrap(updateMe));

export default router;
