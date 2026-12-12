// A trip booking made by a customer (or a guest).
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";
import { BOOKING_STATUSES } from "../utils/bookingStatus.js";

const Mixed = mongoose.Schema.Types.Mixed; // "Mixed" = store whatever the site sends

const bookingSchema = new mongoose.Schema(
  {
    id: idField,
    destinationId: { type: String, required: true, index: true },
    destination: { type: String, required: true },
    country: String,
    date: String,
    days: Mixed, // can be 3 or "3 Days"
    travellers: Mixed,
    adults: Number,
    kids: Number,
    kidAges: [Number],
    timeOfDay: String,
    travelType: String,
    budget: String,
    totalBudget: { type: Number, default: 0 },
    stay: String,
    transport: String,
    transportOption: String, // which ticket class was chosen
    transportName: String,
    transportClass: String,
    transportPrice: Number,
    rooms: Number,
    extraBeds: Number,
    roomTypeId: String,
    mealPlan: String,
    foodSelections: [String],
    outbound: Mixed,
    return: Mixed,
    pickup: Mixed,
    pickupCityId: String,
    pickupCity: String,
    pickupAddress: Mixed,
    pickupContactPhone: String,
    pickupConfirmed: { type: Boolean, default: false },
    interests: [String],
    activities: [String],
    image: String,
    hotel: Mixed,
    itinerary: Mixed,
    unscheduled: Mixed, // [{ id, name, interest }] places that did not fit; display only, never priced
    status: { type: String, enum: BOOKING_STATUSES, default: "Confirmed" }, // new bookings start at "Awaiting payment" (set by the server)
    isActive: { type: Boolean, default: true },
    // money (all set by the server, never by the browser)
    paymentStatus: String, // Unpaid | Advance paid | Fully paid | Refund pending | Refunded
    advanceAmount: Number,
    amountPaid: { type: Number, default: 0 },
    balanceDue: Number,
    paymentMethod: Mixed,
    transactionId: String,
    statusHistory: Mixed, // [{ status, at, by, note }] shown to the customer as a timeline
    adminNote: String,
    cancellation: Mixed, // { requestedAt, reason, fromStatus }
    refund: Mixed, // { amount, status: pending | done, reason, closedAs }
    bookedAt: String,

    // who made the booking (empty for guests)
    customerId: { type: String, index: true },
    customerName: String,
    customerEmail: String,
    customerPhone: String,

    // details typed at checkout
    contact: Mixed, // { name, phone, email, address, city, emergencyName, emergencyPhone }
    travellerDetails: Mixed, // [{ name, age, gender }]
    specialRequests: String,
  },
  { ...schemaOptions, timestamps: true }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
