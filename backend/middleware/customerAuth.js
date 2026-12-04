// CUSTOMER LOGIN
// After login the server gives the browser a "cookie" holding a token (JWT).
// The browser sends the cookie back on every request, so the server knows who it is.
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import Customer from "../models/Customer.js";
import { HttpError } from "./errors.js";

const COOKIE_NAME = "customer_token";

// cookie settings: in production the site and server are on different addresses,
// so the cookie needs sameSite "none" + secure
function cookieSettings() {
  return {
    httpOnly: true, // JavaScript in the browser cannot read it
    sameSite: config.production ? "none" : "lax",
    secure: config.production,
  };
}

// Log the customer in: create a token valid for 7 days and put it in a cookie
export function signIn(res, customer) {
  const token = jwt.sign({ sub: customer.id }, config.jwtSecret, { expiresIn: "7d" });
  res.cookie(COOKIE_NAME, token, { ...cookieSettings(), maxAge: 7 * 24 * 60 * 60 * 1000 });
}

// Log out: remove the cookie
export function signOut(res) {
  res.clearCookie(COOKIE_NAME, cookieSettings());
}

// Finds the logged-in customer from the cookie. Returns null if nobody is logged in.
async function findLoggedInCustomer(req) {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (payload.kind) return null; // phone-proof tokens are not logins
    const customer = await Customer.findOne({ id: payload.sub });
    if (customer && customer.status !== "Inactive") return customer;
    return null;
  } catch (error) {
    return null; // bad or expired token = not logged in
  }
}

// Use on routes anyone can open. Sets req.customer if logged in (otherwise null).
export async function optionalCustomer(req, res, next) {
  try {
    req.customer = await findLoggedInCustomer(req);
    next();
  } catch (error) {
    next(error);
  }
}

// Use on routes that need a logged-in customer. Sends "401 Please log in" otherwise.
export async function requireCustomer(req, res, next) {
  try {
    req.customer = await findLoggedInCustomer(req);
    if (!req.customer) throw new HttpError(401, "Please log in.");
    next();
  } catch (error) {
    next(error);
  }
}


// ---------- PHONE PROOF (guest checkout and registration) ----------
// After a phone number is verified by OTP the browser gets a second cookie that says
// "this browser proved it owns this number". It is not a login.
//   phone_proof  30 minutes  needed to place a booking or to register (fresh proof)
//   guest_token  30 days     lets a guest see and pay for the bookings made with that number
const PROOF_COOKIE = "phone_proof";
const GUEST_COOKIE = "guest_token";
const PROOF_MINUTES = 30;

export function setPhoneProof(res, phone, purpose) {
  const proof = jwt.sign({ phone, purpose, kind: "proof" }, config.jwtSecret, { expiresIn: PROOF_MINUTES * 60 });
  res.cookie(PROOF_COOKIE, proof, { ...cookieSettings(), maxAge: PROOF_MINUTES * 60 * 1000 });
  if (purpose === "guest") {
    const guest = jwt.sign({ phone, kind: "guest" }, config.jwtSecret, { expiresIn: "30d" });
    res.cookie(GUEST_COOKIE, guest, { ...cookieSettings(), maxAge: 30 * 24 * 60 * 60 * 1000 });
  }
}

export function clearPhoneProof(res) {
  res.clearCookie(PROOF_COOKIE, cookieSettings());
  res.clearCookie(GUEST_COOKIE, cookieSettings());
}

function readToken(req, name, kind) {
  const token = req.cookies ? req.cookies[name] : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return payload.kind === kind ? payload : null;
  } catch {
    return null;
  }
}

// the phone this browser verified in the last 30 minutes for this purpose (or "" )
export function freshVerifiedPhone(req, purpose) {
  const payload = readToken(req, PROOF_COOKIE, "proof");
  return payload && payload.purpose === purpose ? payload.phone : "";
}

// the phone of a guest who verified on this browser in the last 30 days (or "")
export function guestPhone(req) {
  return readToken(req, GUEST_COOKIE, "guest")?.phone || "";
}

// Sets req.customer (logged in or null) and req.guestPhone (verified guest phone or "").
export async function optionalBooker(req, res, next) {
  try {
    req.customer = await findLoggedInCustomer(req);
    req.guestPhone = guestPhone(req);
    next();
  } catch (error) {
    next(error);
  }
}

// does this request own the booking? A logged-in customer owns bookings with their id.
// A verified guest owns bookings made with their number that no account has claimed yet.
export function ownsBooking(req, booking) {
  if (!booking) return false;
  if (req.customer && booking.customerId === req.customer.id) return true;
  return Boolean(req.guestPhone) && !booking.customerId && booking.customerPhone === req.guestPhone;
}
