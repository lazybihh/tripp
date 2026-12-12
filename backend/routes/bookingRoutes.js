// BOOKINGS                  mounted at /api/bookings
//
//   POST   /api/bookings              Checkout -> save a new booking (guest or logged in; the phone must be OTP-verified)
//                                     starts at "Awaiting payment"; the server works out price and advance
//   GET    /api/bookings/mine         My bookings (logged in)
//   GET    /api/bookings/mine/:id     One of my bookings
//   GET    /api/bookings/session/:id  One booking for its owner (logged in, or a guest who verified the number)
//   POST   /api/bookings/:id/cancel   Owner cancels (unpaid) or asks to cancel (paid)
//   DELETE /api/bookings/mine/:id     Remove a closed or unpaid booking from my list
//   POST   /api/bookings/:id/decision Admin: approve | reject | approve-cancellation | reject-cancellation | mark-refunded
//
//   Admin (Admin > Bookings):
//   GET    /api/bookings           list all
//   GET    /api/bookings/:id       one booking
//   PATCH  /api/bookings/:id       change status / date / days / travellers / budget
//   DELETE /api/bookings/:id       delete
//
// React side: frontend/src/services/bookingService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import { optionalBooker, requireCustomer, freshVerifiedPhone, ownsBooking } from "../middleware/customerAuth.js";
import Payment from "../models/Payment.js";
import Settings from "../models/Settings.js";
import { config } from "../config/env.js";
import { gateway } from "../services/paymentGateway.js";
import { notifyBooking } from "../services/notify.js";
import { normalizePhone, isValidIndianMobile } from "../utils/phone.js";
import { isEmail } from "../utils/validate.js";
import { BOOKING_STATUSES, ADMIN_TRANSITIONS, setStatus, addHistory, advanceFor, money } from "../utils/bookingStatus.js";
import Booking from "../models/Booking.js";
import Destination from "../models/Destination.js";
import { optionalNumber, rebuildTripDetailsFromPlanner, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { roomQuote } from "../../shared/planner/beds.js";
import { findHotel, selectedRoom } from "../../shared/planner/pricing.js";
import { HttpError } from "../middleware/errors.js";
import { requireText, pick, validatePickup } from "../utils/validate.js";
import { newId } from "../utils/ids.js";
import { startRefunds, finishRefundIfDone } from "../services/refundService.js";
import {
  canEditPickup, checkTrip, getTripCostBreakdown, getPartyUnits, isPlannable, loadPlannerRules, normalizeTripParty, withDefaults,
} from "../utils/plannerRules.js";



// ---- Inline controller logic: bookingController ----
// BOOKINGS
//   createBooking          BookingSummary page -> save a new booking (guests allowed)
//   listMyBookings         My Trips page       -> only the logged-in customer's bookings
//   deleteMyBooking        My Trips page       -> a customer removes their own booking
//   listBookings ... deleteBooking    Admin > Bookings
// the booking fields the website may send
export const BOOKING_FIELDS = [
  "destinationId", "destination", "country", "date", "days", "travellers", "adults", "kids", "kidAges",
  "timeOfDay", "travelType", "budget", "totalBudget",
  "stay", "transport", "interests", "activities", "image", "hotel", "itinerary", "unscheduled", "bookedAt",
  "transportOption", "transportName", "transportClass", "transportPrice",
  "rooms", "extraBeds", "roomTypeId", "mealPlan", "foodSelections", "outbound", "return",
  "pickup",
  "contact", "travellerDetails", "specialRequests",
];

const text = (value, max) => String(value ?? "").trim().slice(0, max);

// checkout details: keep only known text fields, limited in length
function cleanContact(input) {
  const c = input && typeof input === "object" ? input : {};
  const contact = {
    name: text(c.name, 80), phone: text(c.phone, 30), email: text(c.email, 120),
    address: text(c.address, 250), city: text(c.city, 80),
    emergencyName: text(c.emergencyName, 80), emergencyPhone: text(c.emergencyPhone, 30),
  };
  if (!contact.name) throw new HttpError(400, "Enter the main traveller's name.");
  contact.phone = normalizePhone(contact.phone);
  if (!contact.phone || (contact.phone.startsWith("+91") && !isValidIndianMobile(contact.phone))) {
    throw new HttpError(400, "Enter a valid mobile number.");
  }
  if (!isEmail(contact.email)) throw new HttpError(400, "Enter a valid email address.");
  contact.email = contact.email.toLowerCase();
  if (contact.emergencyPhone) contact.emergencyPhone = normalizePhone(contact.emergencyPhone) || contact.emergencyPhone;
  return contact;
}

function cleanTravellers(input, count) {
  const rows = Array.isArray(input) ? input.slice(0, 20) : [];
  if (rows.length !== count) throw new HttpError(400, "Enter the details of every traveller.");
  return rows.map((row) => {
    const name = text(row?.name, 80);
    const age = Number(row?.age);
    if (!name) throw new HttpError(400, "Every traveller needs a name.");
    if (!Number.isInteger(age) || age < 0 || age > 120) throw new HttpError(400, "Enter a valid age for every traveller.");
    return { name, age, gender: text(row?.gender, 20) };
  });
}

export function prepareBookingPickup(data, destination, rules) {
  const selectedTransportIds = new Set([
    String(data.outbound?.transportOption || data.transportOption || "").split("::")[0],
    String(data.return?.transportOption || "").split("::")[0],
  ].filter(Boolean));
  const needsDoor = !data.pickup?.ownTransport && (destination.planner?.transport || [])
    .some((item) => selectedTransportIds.has(String(item.id)) && item.pickupType === "door");
  if (!data.pickup || typeof data.pickup !== "object" || Array.isArray(data.pickup)) {
    throw new HttpError(400, "Choose a pickup city or select own travel.");
  }
  const cleanedPickup = validatePickup(data.pickup, rules, { requireAddress: needsDoor, requireCity: true });
  data.pickup = cleanedPickup;
  data.pickupCityId = cleanedPickup.cityId;
  data.pickupCity = cleanedPickup.cityName;
  data.pickupAddress = cleanedPickup.address;
  data.pickupContactPhone = cleanedPickup.contactPhone;
  data.pickupConfirmed = false;
  return cleanedPickup;
}

// ---------- CREATE A BOOKING (public) ----------
// If the customer is logged in, their details are attached automatically.
export async function createBooking(req, res) {
  const data = pick(req.body, BOOKING_FIELDS);
  for (const field of ["activities", "interests", "foodSelections", "kidAges", "itinerary", "unscheduled", "travellerDetails"]) {
    if (data[field] !== undefined && !Array.isArray(data[field])) throw new HttpError(400, `${field} must be a list.`);
    if (Array.isArray(data[field]) && data[field].length > 100) throw new HttpError(400, `${field} contains too many items.`);
  }
  if (Array.isArray(data.foodSelections) && data.foodSelections.some((id) => typeof id !== "string" || id.length > 120)) {
    throw new HttpError(400, "Food selections must be valid option IDs.");
  }
  data.destinationId = requireText(data.destinationId, "Destination", { max: 120 });
  data.destination = requireText(data.destination, "Destination", { max: 120 });

  const row = await Destination.findOne({ id: data.destinationId });
  if (!row) throw new HttpError(400, "Choose a valid destination.");
  const destination = { ...row.data, published: row.published };
  data.destination = destination.name;
  if (!isPlannable(destination)) {
    throw new HttpError(400, "Trip planning is not available for this destination.");
  }
  const rules = withDefaults(await loadPlannerRules());
  prepareBookingPickup(data, destination, rules);
  const hasPlannerPartyFields = ["adults", "kids", "kidAges", "timeOfDay"]
    .some((field) => Object.hasOwn(data, field));
  const party = normalizeTripParty(data, rules, { requireTime: hasPlannerPartyFields });
  if (!party.ok) throw new HttpError(400, party.message);
  Object.assign(data, party.party);
  if (Number(data.days) === 1) {
    data.rooms = 0;
    data.extraBeds = 0;
    data.roomTypeId = "";
  }
  if (Number(data.days) > 1 && data.rooms !== undefined && data.rooms !== null && data.rooms !== "") {
    if (!Number.isInteger(Number(data.rooms)) || Number(data.rooms) < 0 || Number(data.rooms) > 50) {
      throw new HttpError(400, "Room count must be a whole number from 0 to 50.");
    }
  }
  if (Number(data.days) > 1 && data.extraBeds !== undefined && data.extraBeds !== null && data.extraBeds !== "") {
    if (!Number.isInteger(Number(data.extraBeds)) || Number(data.extraBeds) < 0 || Number(data.extraBeds) > 100) {
      throw new HttpError(400, "Extra bed count must be a whole number from 0 to 100.");
    }
  }
  const check = checkTrip(destination, data, rules, { requirePickupAddress: true });
  if (!check.ok) throw new HttpError(400, check.message);
  const rebuilt = rebuildTripDetailsFromPlanner(destination.planner, data, getPartyUnits(data, rules)?.totalUnits);
  if (!rebuilt.ok) throw new HttpError(400, rebuilt.message);
  Object.assign(data, rebuilt.trip);
  if (Array.isArray(data.activities)) {
    const places = destination?.planner?.places || [];
    data.activities = resolvePlaceActivityKeys(destination, data.activities);
    data.interests = [...new Set(places.filter((place) =>
      data.activities.includes(String(place.id || place.name)) ||
      (place.activities || []).some((activity) => data.activities.includes(`${place.id}:${activity.id}`)))
      .map((place) => place.interest).filter(Boolean))];
  }
  data.contact = cleanContact(data.contact);
  // The contact number must be one this browser proved by OTP in the last 30 minutes
  // (a logged-in customer may also use their own verified number).
  const ownVerified = req.customer?.phoneVerified && req.customer.phone === data.contact.phone;
  if (!ownVerified && freshVerifiedPhone(req, "guest") !== data.contact.phone) {
    throw new HttpError(403, "Please verify your mobile number with the code we send before paying.");
  }
  data.travellerDetails = cleanTravellers(data.travellerDetails, Number(data.travellers));
  data.specialRequests = text(data.specialRequests, 1000);
  data.unscheduled = (Array.isArray(data.unscheduled) ? data.unscheduled : []).slice(0, 50)
    .map((place) => ({ id: text(place?.id, 120), name: text(place?.name, 200), interest: text(place?.interest, 80) }));
  const price = getTripCostBreakdown(destination, data, rules);
  if (!price) throw new HttpError(400, "Review your room and ticket choices before booking.");
  const estimatedTotal = price.total;
  if (data.outbound) data.transportPrice = price.transportOutbound;
  data.rooms = price.rooms;
  if (price.rooms > 0) {
    const pricedHotel = findHotel(destination, data);
    const pricedParty = getPartyUnits(data, rules);
    const pricedRoom = selectedRoom(pricedHotel, data, pricedParty);
    const stay = pricedRoom && roomQuote(pricedHotel, pricedRoom, pricedParty, price.rooms, optionalNumber(data.extraBeds));
    if (!stay) throw new HttpError(400, "Review your room choice before booking.");
    data.roomTypeId = pricedRoom.id;
    data.extraBeds = stay.extras;
  }
  // Always save the server calculation; the submitted total is display-only input.
  data.totalBudget = estimatedTotal;

  // The site shows the customer a booking number like "BK-123456".
  // Keep that same number, unless it is already used.
  let id = newId("BK");
  const wanted = req.body?.id;
  if (typeof wanted === "string" && /^BK-\d{6,}$/.test(wanted)) {
    const taken = await Booking.exists({ id: wanted });
    if (!taken) id = wanted;
  }

  const settings = await Settings.findOne();
  const advancePercent = settings?.advancePercent || config.advancePercent;
  const advanceAmount = advanceFor(estimatedTotal, advancePercent);
  const booking = await Booking.create({
    ...data,
    pickupConfirmed: false,
    id: id,
    status: "Awaiting payment",
    paymentStatus: "Unpaid",
    advanceAmount,
    amountPaid: 0,
    balanceDue: estimatedTotal,
    statusHistory: [{ status: "Awaiting payment", at: new Date().toISOString(), by: "customer", note: "Booking created" }],
    isActive: true,
    customerPhone: data.contact.phone,
    bookedAt: new Date().toISOString(),
    ...(req.customer ? {
      customerId: req.customer.id,
      customerName: req.customer.name || data.contact.name,
      customerEmail: req.customer.email || data.contact.email,
    } : { customerName: data.contact.name, customerEmail: data.contact.email }),
  });

  await notifyBooking(booking, {
    title: `Booking ${booking.id} received`,
    body: `We saved your ${booking.destination} trip. Pay the advance of ₹${Number(advanceAmount).toLocaleString("en-IN")} to send it to our team for approval.`,
    key: `${booking.id}:received`, sms: false,
  });
  res.status(201).json({ ...booking.toJSON(), advancePercent });
}

// ---------- MY TRIPS (logged-in customer) ----------
export async function listMyBookings(req, res) {
  const bookings = await Booking.find({ customerId: req.customer.id }).sort({ bookedAt: -1 });
  res.json(bookings);
}

export async function deleteMyBooking(req, res) {
  // customerId is in the filter, so a customer can only delete their OWN booking
  const booking = await Booking.findOne({ id: req.params.id, customerId: req.customer.id });
  if (!booking) return res.json({ ok: true });
  const removable = ["Awaiting payment", "Rejected", "Cancelled", "Refunded"].includes(booking.status) && !(booking.amountPaid > 0 && booking.status !== "Refunded");
  if (!removable) throw new HttpError(409, "This booking cannot be removed. Ask for a cancellation instead.");
  await Booking.deleteOne({ id: booking.id });
  res.json({ ok: true });
}

export async function applyMyBookingPickupUpdate(booking, body, rules, now = new Date()) {
  const editCheck = canEditPickup(booking, rules, now);
  if (!editCheck.ok) {
    throw new HttpError(403, editCheck.message || "Contact support to change pickup details.");
  }
  const incoming = body?.pickup && typeof body.pickup === "object" ? body.pickup : body;
  const mergedPickup = {
    ownTransport: false,
    cityId: booking.pickupCityId || booking.pickup?.cityId || "",
    cityName: booking.pickupCity || booking.pickup?.cityName || "",
    address: incoming?.address ?? {
      line: incoming?.line ?? booking.pickupAddress?.line ?? "",
      landmark: incoming?.landmark ?? booking.pickupAddress?.landmark ?? "",
      pincode: incoming?.pincode ?? booking.pickupAddress?.pincode ?? "",
    },
    contactPhone: incoming?.contactPhone ?? booking.pickupContactPhone ?? "",
  };
  const cleaned = validatePickup(mergedPickup, rules, { requireAddress: true, requireCity: false });
  booking.pickup = { ...(booking.pickup || {}), ...cleaned };
  booking.pickupAddress = cleaned.address;
  booking.pickupContactPhone = cleaned.contactPhone;
  return booking;
}

export async function updateMyBookingPickup(req, res) {
  const booking = await Booking.findOne({ id: req.params.id, customerId: req.customer.id });
  if (!booking) throw new HttpError(404, "Booking not found.");
  const rules = withDefaults(await loadPlannerRules());
  await applyMyBookingPickupUpdate(booking, req.body, rules);
  await booking.save();
  res.json(booking);
}

// ---------- ONE BOOKING (owner) ----------
export async function getMyBooking(req, res) {
  const booking = await Booking.findOne({ id: req.params.id, customerId: req.customer.id });
  if (!booking) throw new HttpError(404, "Booking not found.");
  res.json(booking);
}

export async function getSessionBooking(req, res) {
  const booking = await Booking.findOne({ id: req.params.id });
  if (!ownsBooking(req, booking)) throw new HttpError(404, "Booking not found.");
  res.json(booking);
}

// ---------- CANCEL (owner) ----------
export async function cancelBooking(req, res) {
  const booking = await Booking.findOne({ id: req.params.id });
  if (!ownsBooking(req, booking)) throw new HttpError(404, "Booking not found.");
  const reason = text(req.body?.reason, 500);
  if (booking.status === "Awaiting payment") {
    setStatus(booking, "Cancelled", "customer", reason || "Cancelled before payment");
    booking.isActive = false;
    await booking.save();
    await notifyBooking(booking, { title: `Booking ${booking.id} cancelled`, body: "You cancelled this booking before paying. Nothing was charged." });
    return res.json(booking);
  }
  if (!["Payment received", "Awaiting admin approval", "Confirmed", "Pending"].includes(booking.status)) {
    throw new HttpError(409, "This booking can no longer be cancelled.");
  }
  if (!reason) throw new HttpError(400, "Please tell us why you want to cancel.");
  booking.cancellation = { requestedAt: new Date().toISOString(), reason, fromStatus: booking.status };
  setStatus(booking, "Cancellation requested", "customer", reason);
  await booking.save();
  await notifyBooking(booking, { title: `Cancellation requested for ${booking.id}`, body: "We received your request. Our team will review it and update you shortly." });
  res.json(booking);
}

// ---------- ADMIN DECISIONS ----------
export async function decideBooking(req, res) {
  const action = String(req.body?.action || "");
  const rule = ADMIN_TRANSITIONS[action];
  if (!rule) throw new HttpError(400, "Unknown action.");
  const booking = await Booking.findOne({ id: req.params.id });
  if (!booking) throw new HttpError(404, "This record no longer exists.");
  if (!rule.from.includes(booking.status)) throw new HttpError(409, `A booking that is "${booking.status}" cannot be changed this way.`);
  const note = text(req.body?.note, 300);
  const paid = Number(booking.amountPaid) || 0;
  const title = (t) => `${t} (${booking.id})`;

  if (action === "approve") {
    setStatus(booking, "Confirmed", "admin", note || "Approved");
    booking.isActive = true;
    await booking.save();
    await notifyBooking(booking, {
      title: title("Booking confirmed"),
      body: `Your trip to ${booking.destination} is confirmed.${booking.balanceDue > 0 ? ` Balance of ${money(booking.balanceDue)} is due before travel.` : ""}`,
    });
  } else if (action === "reject" || action === "approve-cancellation") {
    const closedAs = action === "reject" ? "Rejected" : "Cancelled";
    const requested = req.body?.refundAmount;
    let refundAmount = paid;
    if (requested !== undefined && requested !== null && requested !== "") {
      refundAmount = Math.round(Number(requested));
      if (!Number.isFinite(refundAmount) || refundAmount < 0 || refundAmount > paid) throw new HttpError(400, `Refund must be between ₹0 and ${money(paid)}.`);
    }
    setStatus(booking, closedAs, "admin", note || closedAs);
    booking.isActive = false;
    if (refundAmount > 0) {
      booking.refund = { amount: refundAmount, status: "pending", reason: note, closedAs };
      booking.paymentStatus = "Refund pending";
      setStatus(booking, "Refund pending", "admin", `Refund of ${money(refundAmount)} to be processed`);
    }
    await booking.save();
    await notifyBooking(booking, {
      title: title(closedAs === "Rejected" ? "Booking could not be confirmed" : "Booking cancelled"),
      body: refundAmount > 0 ? `A refund of ${money(refundAmount)} will be sent to your original payment method.` : "No payment was taken for this booking.",
    });
  } else if (action === "reject-cancellation") {
    const back = booking.cancellation?.fromStatus || "Confirmed";
    setStatus(booking, BOOKING_STATUSES.includes(back) ? back : "Confirmed", "admin", note || "Cancellation request declined");
    booking.cancellation = undefined;
    await booking.save();
    await notifyBooking(booking, { title: title("Cancellation declined"), body: note || "Your booking stays active." });
  } else if (action === "mark-refunded") {
    // the administrator approves the refund here; the payment gateway has to confirm it before it counts as done
    booking.refund = { ...(booking.refund || {}), approvedBy: req.admin?.email || req.admin?.id || "", approvedAt: new Date().toISOString() };
    await startRefunds(booking, Number(booking.refund?.amount) || 0, req.admin?.id);
    addHistory(booking, booking.status, "admin", note || `Refund of ${money(booking.refund.amount)} sent to the payment gateway`);
    await notifyBooking(booking, { title: title("Refund initiated"), body: `A refund of ${money(booking.refund.amount)} has been started. It can take 5 to 7 working days to show in your account.`, key: `${booking.id}:refund-start` });
    await finishRefundIfDone(booking);
  }
  res.json(booking);
}

// ---------- ADMIN: list, get one, change, delete ----------
// the only fields the admin may change
// Admin may correct the trip details. The lifecycle and money fields stay out: status only moves through
// /:id/decision (so a refund cannot be skipped by editing a record) and the total is priced by the server.
const ADMIN_FIELDS = ["isActive", "date", "days", "travellers", "adults", "kids", "kidAges", "timeOfDay"];

export async function listBookings(req, res) {
  res.json(await Booking.find().sort({ bookedAt: -1 }));
}

export async function getBooking(req, res) {
  const booking = await Booking.findOne({ id: req.params.id });
  if (!booking) throw new HttpError(404, "Not found");
  res.json(booking);
}

export async function updateBooking(req, res) {
  const changes = pick(req.body, ADMIN_FIELDS);
  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, "Only the trip details can be edited here. Use the booking actions to change its status.");
  }
  const booking = await Booking.findOneAndUpdate(
    { id: req.params.id },
    { $set: changes },
    { new: true, runValidators: true }
  );
  if (!booking) throw new HttpError(404, "This record no longer exists.");
  res.json(booking);
}

export async function applyAdminBookingPickupUpdate(booking, body, rules) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Pickup update must be an object.");
  }
  const hasAddressInput = body.address !== undefined || body.line !== undefined ||
    body.landmark !== undefined || body.pincode !== undefined ||
    body.contactPhone !== undefined || body.pickup !== undefined;
  if (hasAddressInput) {
    const incoming = body.pickup && typeof body.pickup === "object" ? body.pickup : body;
    const mergedPickup = {
      ownTransport: false,
      cityId: booking.pickupCityId || booking.pickup?.cityId || "",
      cityName: booking.pickupCity || booking.pickup?.cityName || "",
      address: incoming?.address ?? {
        line: incoming?.line ?? booking.pickupAddress?.line ?? "",
        landmark: incoming?.landmark ?? booking.pickupAddress?.landmark ?? "",
        pincode: incoming?.pincode ?? booking.pickupAddress?.pincode ?? "",
      },
      contactPhone: incoming?.contactPhone ?? booking.pickupContactPhone ?? "",
    };
    const cleaned = validatePickup(mergedPickup, rules, { requireAddress: true, requireCity: false });
    booking.pickup = { ...(booking.pickup || {}), ...cleaned };
    booking.pickupAddress = cleaned.address;
    booking.pickupContactPhone = cleaned.contactPhone;
  }
  if (body.pickupConfirmed !== undefined) {
    if (typeof body.pickupConfirmed !== "boolean") {
      throw new HttpError(400, "pickupConfirmed must be true or false.");
    }
    booking.pickupConfirmed = body.pickupConfirmed;
  }
  return booking;
}

export async function updateAdminBookingPickup(req, res) {
  const booking = await Booking.findOne({ id: req.params.id });
  if (!booking) throw new HttpError(404, "This record no longer exists.");
  const rules = withDefaults(await loadPlannerRules());
  await applyAdminBookingPickupUpdate(booking, req.body, rules);
  await booking.save();
  res.json(booking);
}

export async function deleteBooking(req, res) {
  await Booking.deleteOne({ id: req.params.id });
  res.json({ ok: true });
}


const router = Router();

router.post("/", optionalBooker, wrap(createBooking));

// the /mine routes must stay BEFORE "/:id", otherwise "mine" would be read as an id
router.get("/mine", requireCustomer, wrap(listMyBookings));
router.get("/mine/:id", requireCustomer, wrap(getMyBooking));
router.get("/session/:id", optionalBooker, wrap(getSessionBooking));
router.post("/:id/cancel", optionalBooker, wrap(cancelBooking));
router.post("/:id/decision", adminOnly, wrap(decideBooking));
router.patch("/mine/:id/pickup", requireCustomer, wrap(updateMyBookingPickup));
router.delete("/mine/:id", requireCustomer, wrap(deleteMyBooking));

router.get("/", adminOnly, wrap(listBookings));
router.get("/:id", adminOnly, wrap(getBooking));
router.patch("/:id/pickup", adminOnly, wrap(updateAdminBookingPickup));
router.patch("/:id", adminOnly, wrap(updateBooking));
router.delete("/:id", adminOnly, wrap(deleteBooking));

export default router;
