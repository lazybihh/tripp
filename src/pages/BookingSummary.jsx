// BookingSummary.jsx - Trip checkout. Guest or logged-in customer -> mobile OTP -> real booking record -> real payment gateway.
//   * The booking is saved on the server as "Awaiting payment". Only a gateway-verified payment moves it on.
//   * After the advance is paid the booking waits for our team ("Awaiting admin approval"). It is NEVER confirmed here.
//   * Guest checkout does not create an account. Email is for updates only and is not verified.
import { useEffect, useMemo, useState } from "react";
import { optionalNumber } from "../../shared/migratePlaces.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiLock, FiShield, FiCalendar, FiCheck, FiClock, FiHome, FiMapPin, FiNavigation, FiUsers, FiArrowLeft, FiUser, FiLogIn } from "react-icons/fi";

import "./BookingSummary.css";
import "./CheckoutFlow.css";

import OtpVerify from "../components/OtpVerify";
import { usePayBooking, PayMessages } from "../components/PayBooking";
import { bookingActions } from "../services/accountService";
import { API_MODE } from "../services/api";
import { statusInfo, formatRupees } from "../services/bookingStatus";
import { tripDraftService } from "../services/tripService";
import { useAuth } from "../context/AuthContext";
import { useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import {
  checkTrip,
  getBudgetCap,
  getPartyUnits,
  estimateTripCost,
  getTripCostBreakdown,
  foodSelectionNames,
  isPlannable,
} from "../services/plannerService.js";
import { describePartyText, formatTripDate } from "../services/format";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=90";

const addTripDays = (value, days = 0) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + Math.max(0, Number(days) || 0));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// Not the same as utils/format.js (shows "₹0" for anything that is not a number), so it stays local.
const formatPrice = (value) => {
  const number = Number(value || 0);
  if (!number) return "₹0";
  return `₹${number.toLocaleString("en-IN")}`;
};

// Same rule as the server (utils/bookingStatus.js advanceFor): shown before the booking is saved. The server's figure is the real one.
const advancePreview = (total, percent) => {
  const t = Math.max(0, Math.round(Number(total) || 0));
  if (!t) return 0;
  return Math.min(t, Math.max(1, Math.ceil((t * Number(percent || 30)) / 100)));
};

// Errors for the traveller details block ({} when everything is fine). The phone is checked by OTP, not typed.
const validateTravellerDetails = (contact, travellerRows) => {
  const found = {};
  if (!contact.name.trim()) found.contact_name = "Enter the main traveller's name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) found.contact_email = "Enter a valid email address";
  travellerRows.forEach((row, index) => {
    const age = Number(row.age);
    if (!row.name.trim() || row.age === "" || !Number.isInteger(age) || age < 0 || age > 120) {
      found[`traveller_${index}`] = "Enter a name and a valid age";
    }
  });
  return found;
};

// The booking sent to the server. Status, payment and price are decided by the server, never by this page.
const buildBooking = ({
  trip, destination, adults, kids, kidAges, rules, totalAmount, contact, travellerRows, specialRequests,
}) => ({
  destinationId: destination.id,
  destination: trip.destination || "Your Trip",
  country: trip.country || "India",
  date: trip.date || "",
  days: trip.days || 1,
  travellers: adults + kids,
  adults,
  kids,
  kidAges,
  timeOfDay: trip.timeOfDay || rules.timeSlots?.find((slot) => slot.enabled)?.id || "",
  budget: trip.budget || "",
  totalBudget: totalAmount,
  travelType: trip.travelType || "Solo",
  stay: trip.stay || "Any",
  transport: trip.pickup?.ownTransport ? "Any" : (trip.transport || "Any"),
  transportOption: trip.pickup?.ownTransport ? undefined : (trip.transportOption || undefined),
  transportName: trip.pickup?.ownTransport ? "" : (trip.transportName || trip.outbound?.name || ""),
  transportClass: trip.pickup?.ownTransport ? "" : (trip.transportClass || trip.outbound?.className || ""),
  transportPrice: trip.pickup?.ownTransport ? 0 : (optionalNumber(trip.transportPrice) ?? 0),
  rooms: optionalNumber(trip.rooms) ?? 1,
  roomTypeId: trip.roomTypeId || "",
  mealPlan: trip.mealPlan || trip.hotel?.mealPlan || "Room only",
  foodSelections: Array.isArray(trip.foodSelections) ? trip.foodSelections : [],
  outbound: trip.pickup?.ownTransport ? undefined : (trip.outbound || { transportOption: trip.transportOption, date: trip.date }),
  return: trip.pickup?.ownTransport ? undefined : (trip.return || { transportOption: trip.transportOption, date: addTripDays(trip.date, Math.max(0, Number(trip.days || 1) - 1)) }),
  pickup: trip.pickup || undefined,
  pickupCityId: trip.pickup?.ownTransport ? "" : (trip.pickup?.cityId || ""),
  pickupCity: trip.pickup?.ownTransport ? "" : (trip.pickup?.cityName || ""),
  pickupAddress: trip.pickup?.ownTransport ? null : (trip.pickup?.address || null),
  pickupContactPhone: trip.pickup?.ownTransport ? "" : (trip.pickup?.contactPhone || ""),
  contact: Object.fromEntries(Object.entries(contact).map(([key, value]) => [key, String(value).trim()])),
  travellerDetails: travellerRows.map((row) => ({
    name: row.name.trim(), age: Number(row.age), gender: row.gender,
  })),
  specialRequests: specialRequests.trim(),
  interests: Array.isArray(trip.interests) ? trip.interests : [],
  activities: Array.isArray(trip.activities) ? trip.activities : [],
  image: trip.image || FALLBACK_IMAGE,
  hotel: trip.hotel || null,
  itinerary: trip.itinerary || [],
  unscheduled: trip.unscheduled || [],
});

const EMPTY_CONTACT = { name: "", email: "", address: "", city: "", emergencyName: "", emergencyPhone: "" };

function useBookingCheckout() {
  const navigate = useNavigate();
  const { customer, loading: authLoading } = useAuth();
  const { publishedDestinations } = useDestinations();
  const { rules, error: rulesError } = usePlannerRules();
  const payment = usePayBooking();

  const [trip, setTrip] = useState(null);
  const [tripDraftError, setTripDraftError] = useState("");
  const [loadedTripCustomerId, setLoadedTripCustomerId] = useState(undefined);
  const [hasLoadedTrip, setHasLoadedTrip] = useState(false);
  const tripLoading = authLoading || !hasLoadedTrip || loadedTripCustomerId !== (customer?.id || null);
  const destination = publishedDestinations.find((item) => item.id === trip?.destinationId);
  const hotelName = trip?.hotel?.name || (typeof trip?.hotel === "string" ? trip.hotel : "Not selected");
  const selectedHotelStars = Number(trip?.hotel?.stars) || 0;
  const ticketName = [trip?.transportName, trip?.transportClass].filter(Boolean).join(" · ") || "Not selected";

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [identity, setIdentity] = useState(""); // "" until a visitor who is not logged in picks "guest"
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [otpKey, setOtpKey] = useState(0);
  const [booking, setBooking] = useState(null); // saved on the server, still unpaid
  const [paidBooking, setPaidBooking] = useState(null); // the booking after the server verified the payment

  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [travellerRows, setTravellerRows] = useState([]);
  const [specialRequests, setSpecialRequests] = useState("");
  const adults = Math.max(1, Number(trip?.adults ?? trip?.travellers) || 1);
  const kids = Math.max(0, Number(trip?.kids) || 0);
  const kidAges = Array.isArray(trip?.kidAges) ? trip.kidAges : [];
  const travellerCount = adults + kids;
  const partySummary = describePartyText(adults, kids, kidAges);

  // A logged-in customer with a verified number uses it. Anyone else proves a number by OTP.
  const accountPhoneVerified = Boolean(customer?.phoneVerified && customer?.phone);
  const phone = accountPhoneVerified ? customer.phone : verifiedPhone;

  useEffect(() => {
    if (!customer) return;
    setContact((current) => ({
      ...current,
      name: current.name || customer.name || "",
      email: current.email || customer.email || "",
    }));
  }, [customer]);

  useEffect(() => {
    setTravellerRows((rows) =>
      Array.from({ length: travellerCount }, (_, index) => {
        const row = rows[index];
        if (!row) return { name: index === 0 ? customer?.name || "" : "", age: "", gender: "" };
        // the account arrives after the page first renders: fill the first traveller's empty name then
        if (index === 0 && !row.name && customer?.name) return { ...row, name: customer.name };
        return row;
      })
    );
  }, [travellerCount, customer?.name]);

  const changeContact = (field) => (event) => {
    setContact((current) => ({ ...current, [field]: event.target.value }));
    setErrors((previous) => ({ ...previous, [`contact_${field}`]: "", payment: "" }));
  };
  const changeTraveller = (index, field, value) => {
    setTravellerRows((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    setErrors((previous) => ({ ...previous, [`traveller_${index}`]: "", payment: "" }));
  };

  // load the saved trip
  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    tripDraftService.get(customer?.id)
      .then((storedTrip) => {
        if (active) setTrip(storedTrip);
      })
      .catch((cause) => {
        if (!active) return;
        setTripDraftError(cause.message || "Could not load your saved trip.");
        setTrip(tripDraftService.getLocal(customer?.id));
      })
      .finally(() => {
        if (active) {
          setLoadedTripCustomerId(customer?.id || null);
          setHasLoadedTrip(true);
        }
      });
    return () => { active = false; };
  }, [authLoading, customer?.id]);

  // price (the server works it out again; this is what the customer sees before paying)
  const totalAmount = useMemo(() => {
    if (!isPlannable(destination) || !trip) return 0;
    return estimateTripCost(destination, { ...trip, hotel: trip.hotel?.id || trip.hotel }, rules);
  }, [destination, rules, trip]);
  const budgetCap = getBudgetCap(trip?.budget || trip?.budgetPreference, rules);
  const withinBudget = Number.isFinite(totalAmount) && totalAmount <= budgetCap;
  const costBreakdown = useMemo(() => {
    if (!isPlannable(destination) || !trip) return null;
    return getTripCostBreakdown(destination, { ...trip, hotel: trip.hotel?.id || trip.hotel }, rules);
  }, [destination, rules, trip]);
  const advancePercent = payment.config?.advancePercent || 30;
  const advanceAmount = booking ? Number(booking.advanceAmount) || 0 : advancePreview(totalAmount, advancePercent);

  const resetPhone = () => { setVerifiedPhone(""); setOtpKey((key) => key + 1); };

  const checkStatus = async () => {
    if (!booking) return;
    try {
      const latest = await bookingActions.getOwn(booking.id);
      if (latest.status !== "Awaiting payment") setPaidBooking(latest);
      else setErrors((previous) => ({ ...previous, payment: "We have not received the payment yet. Please check again in a minute." }));
    } catch (cause) {
      setErrors((previous) => ({ ...previous, payment: cause.message }));
    }
  };

  // The customer changes their mind before paying: close the unpaid booking so they can edit and start again.
  const discardSavedBooking = async () => {
    if (!booking) return;
    try {
      await bookingActions.cancel(booking.id, "Changed details before paying");
      setBooking(null);
      payment.clearError();
    } catch (cause) {
      setErrors((previous) => ({ ...previous, payment: cause.message }));
    }
  };

  const handlePay = async () => {
    if (!trip) return;
    const fail = (message) => setErrors((previous) => ({ ...previous, payment: message }));
    setErrors({});

    if (!API_MODE) return fail("Booking needs the server connection. Set VITE_API_URL and start the backend.");
    if (!isPlannable(destination)) return fail("This destination is no longer available for trip planning.");

    // a booking that was already saved only needs its payment
    let current = booking;
    if (!current) {
      const tripCheck = checkTrip(destination, { ...trip, hotel: trip.hotel?.id || trip.hotel }, rules, { requirePickupAddress: true });
      if (!tripCheck.ok) return fail(tripCheck.message);
      if (!Number.isFinite(totalAmount) || totalAmount <= 0) return fail("The trip estimate is unavailable. Please review your trip.");
      if (totalAmount > getBudgetCap(trip.budget || trip.budgetPreference, rules)) return fail(rules.plannerMessages?.overBudget);
      const detailErrors = validateTravellerDetails(contact, travellerRows);
      if (Object.keys(detailErrors).length) {
        setErrors({ ...detailErrors, payment: "Please complete the traveller details above." });
        return;
      }
      if (!phone) return fail("Please verify your mobile number first.");

      setSaving(true);
      try {
        current = await bookingActions.create(buildBooking({
          trip, destination, adults, kids, kidAges, rules, totalAmount, contact: { ...contact, phone }, travellerRows, specialRequests,
        }));
        setBooking(current);
      } catch (cause) {
        // the number proof lasts 30 minutes
        if (cause.status === 403 && !accountPhoneVerified) resetPhone();
        fail(cause.message);
        return;
      } finally {
        setSaving(false);
      }
    }

    const result = await payment.pay(current.id, "advance");
    if (result.ok) setPaidBooking(result.booking || { ...current, status: "Awaiting admin approval" });
  };

  return {
    navigate, customer, rules, rulesError, trip, tripDraftError, tripLoading,
    totalAmount, withinBudget, costBreakdown, hotelName, selectedHotelStars, ticketName,
    partySummary, kids, travellerCount, contact, travellerRows, specialRequests, setSpecialRequests,
    changeContact, changeTraveller, errors, payment, saving, booking, paidBooking, advanceAmount, advancePercent,
    identity, setIdentity, phone, accountPhoneVerified, otpKey, setVerifiedPhone, resetPhone, checkStatus, discardSavedBooking, handlePay,
    payDisabled: !API_MODE || saving || payment.busy || payment.unavailable || !isPlannable(destination) || (!booking && !withinBudget) || !phone,
  };
}

const BookingSummary = () => {
  const checkout = useBookingCheckout();
  const { navigate, rules, trip, errors, totalAmount, customer, booking, payment } = checkout;

  if (checkout.tripLoading) {
    return (
      <main className="booking-summary-page">
        <p role="status">Loading your trip...</p>
      </main>
    );
  }

  if (checkout.paidBooking) {
    return <CheckoutResult booking={checkout.paidBooking} isGuest={!customer} />;
  }

  if (!trip) {
    return (
      <div className="booking-summary-page">
        {checkout.tripDraftError && <p role="alert" className="trip-draft-error">{checkout.tripDraftError}</p>}
        <div className="booking-empty">
          <h2>No trip found</h2>
          <p>Please create your trip before continuing to payment.</p>
          <button type="button" onClick={() => navigate("/trip-plan")}>
            Create Trip
          </button>
        </div>
      </div>
    );
  }

  const showDetails = Boolean(customer) || checkout.identity === "guest";
  const payLabel = payment.busy
    ? "Processing payment..."
    : checkout.saving
      ? "Saving your booking..."
      : `Pay advance ${formatPrice(checkout.advanceAmount)}`;

  return (
    <div className="booking-summary-page">
      <CheckoutHeader onBack={() => navigate(-1)} />

      <main className="checkout-layout">
        <section className="payment-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">YOUR DETAILS</span>
              <h2>Review and pay the advance</h2>
              <p>You pay part of the trip now. Your booking is confirmed only after our team approves it.</p>
            </div>

            <div className="payment-security">
              <FiShield />
              <span>Secure payment</span>
            </div>
          </div>

          {!API_MODE && <p role="alert" className="field-error">Booking needs the server connection. Set VITE_API_URL and start the backend.</p>}
          {checkout.rulesError && <p role="alert" className="field-error">{checkout.rulesError}</p>}
          {!booking && Number.isFinite(totalAmount) && !checkout.withinBudget && (
            <p role="alert" className="field-error">{rules.plannerMessages?.overBudget}</p>
          )}

          <CheckoutIdentity checkout={checkout} />

          {showDetails && (
            <fieldset className="checkout-fieldset" disabled={Boolean(booking)}>
              <TravellerDetailsForm
                contact={checkout.contact}
                phone={checkout.phone}
                errors={errors}
                travellerRows={checkout.travellerRows}
                travellerCount={checkout.travellerCount}
                specialRequests={checkout.specialRequests}
                onContactChange={checkout.changeContact}
                onTravellerChange={checkout.changeTraveller}
                onSpecialRequestsChange={checkout.setSpecialRequests}
              />
            </fieldset>
          )}

          {showDetails && (
            <>
              <div className="advance-note">
                <div><span>Trip total</span><strong>{formatPrice(totalAmount)}</strong></div>
                <div><span>Advance to pay now{booking ? "" : ` (${checkout.advancePercent}%)`}</span><strong>{formatPrice(checkout.advanceAmount)}</strong></div>
                <div><span>Balance, after we confirm</span><strong>{formatPrice(Math.max(0, (booking ? Number(booking.totalBudget) || totalAmount : totalAmount) - checkout.advanceAmount))}</strong></div>
              </div>

              {booking && (
                <div className="saved-booking" role="status">
                  <p><strong>Booking {booking.id} is saved</strong> but not paid yet. Nothing is booked until the payment goes through.</p>
                  <button type="button" className="pay-secondary" onClick={checkout.discardSavedBooking} disabled={payment.busy}>
                    Cancel this booking and edit details
                  </button>
                </div>
              )}

              {errors.payment && <p role="alert" className="field-error">{errors.payment}</p>}
              <PayMessages payment={payment} onCheckStatus={checkout.checkStatus} />

              <button type="button" className="pay-button" onClick={checkout.handlePay} disabled={checkout.payDisabled}>
                {payment.busy || checkout.saving ? (
                  <>
                    <span className="payment-loader" />
                    {payLabel}
                  </>
                ) : (
                  <>
                    <FiLock />
                    {payLabel}
                  </>
                )}
              </button>
              {!checkout.phone && <p className="checkout-hint">Verify your mobile number above to continue.</p>}

              <div className="payment-note">
                <FiShield />
                <span>You pay on the payment provider's secure window. We never see or store your card, UPI or bank details.</span>
              </div>
            </>
          )}
        </section>

        <BookingSummaryAside
          trip={trip}
          rules={rules}
          partySummary={checkout.partySummary}
          hotelName={checkout.hotelName}
          selectedHotelStars={checkout.selectedHotelStars}
          ticketName={checkout.ticketName}
          totalAmount={totalAmount}
          advanceAmount={checkout.advanceAmount}
          costBreakdown={checkout.costBreakdown}
          kids={checkout.kids}
        />
      </main>
    </div>
  );
};

export default BookingSummary;

// CheckoutIdentity: who is booking. Logged-in customer, or a guest who proves the mobile number by OTP. No account is created for a guest.
function CheckoutIdentity({ checkout }) {
  const location = useLocation();
  const { customer, identity, setIdentity, phone, accountPhoneVerified, otpKey, booking } = checkout;

  if (customer && accountPhoneVerified) {
    return (
      <div className="checkout-verified" role="status">
        <FiUser />
        <span>Booking as <strong>{customer.name}</strong> · <strong>{customer.phone}</strong> (verified)</span>
      </div>
    );
  }

  if (!customer && identity !== "guest") {
    return (
      <div className="checkout-choice">
        <h3>How would you like to book?</h3>
        <div className="checkout-choice-grid">
          <button type="button" className="choice-card" onClick={() => setIdentity("guest")}>
            <FiUser />
            <strong>Continue as guest</strong>
            <small>Verify your mobile number with an OTP. No account is created.</small>
          </button>
          <Link className="choice-card" to="/login" state={{ from: location }}>
            <FiLogIn />
            <strong>Log in or register</strong>
            <small>See all your bookings and payments in My Account.</small>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-otp">
      <h3>{customer ? "Verify your mobile number" : "Verify your mobile number to continue as guest"}</h3>
      <p className="traveller-hint">We text a 6-digit code. This number is used for your booking updates and to open this booking later.</p>
      <OtpVerify
        key={otpKey}
        purpose="guest"
        initialPhone={customer?.phone || ""}
        lockPhone={Boolean(customer?.phone)}
        verifyLabel="Verify number"
        onVerified={(answer, e164) => checkout.setVerifiedPhone(e164)}
      />
      {phone && !customer?.phone && !booking && (
        <button type="button" className="otp-link" onClick={checkout.resetPhone}>Use a different number</button>
      )}
      {!customer && !phone && (
        <button type="button" className="otp-link" onClick={() => setIdentity("")}>Back to booking options</button>
      )}
    </div>
  );
}

// CheckoutResult: shown after the server verified the payment. It states the REAL status. A paid booking is not "confirmed" yet.
function CheckoutResult({ booking, isGuest }) {
  const navigate = useNavigate();
  const info = statusInfo(booking);
  const paid = Number(booking.amountPaid) || 0;
  const heading = paid > 0 && booking.status === "Awaiting admin approval" ? "Payment received" : booking.status;
  const detailPath = isGuest ? `/booking-status/${booking.id}` : `/account/bookings/${booking.id}`;
  return (
    <div className="booking-summary-page">
      <div className="payment-success-card">
        <div className="success-icon">
          <FiCheck />
        </div>

        <span className="success-label">{paid > 0 ? "PAYMENT RECEIVED" : "BOOKING SAVED"}</span>

        <h1>{heading}</h1>

        <p className="success-description">{info.explain}</p>
        {booking.status === "Awaiting admin approval" && (
          <p className="success-description"><strong>Your trip is not confirmed yet.</strong> We will email you as soon as our team approves it. Updates also appear in your account dashboard, or on the booking status page if you booked as a guest.</p>
        )}

        <div className="success-details">
          <div><span>Booking ID</span><strong>{booking.id}</strong></div>
          <div><span>Status</span><strong>{booking.status}</strong></div>
          <div><span>Amount paid</span><strong>{formatPrice(paid)}</strong></div>
          {Number(booking.balanceDue) > 0 && <div><span>Balance still due</span><strong>{formatPrice(booking.balanceDue)}</strong></div>}
          {booking.transactionId && <div><span>Payment reference</span><strong>{booking.transactionId}</strong></div>}
        </div>

        <ul className="result-next">
          {info.next.map((line) => <li key={line}>{line}</li>)}
        </ul>

        {isGuest && (
          <p className="result-guest-note">
            You booked as a guest, so no account was created. You can open this booking again on this device, or log in
            with the same mobile number to see it in My Account.
          </p>
        )}

        <button type="button" className="success-bookings-btn" onClick={() => navigate(detailPath)}>
          View booking status
        </button>
      </div>
    </div>
  );
}


// BookingSummaryAside.jsx — right-hand "Booking Summary" card (trip facts, add-ons, totals) on the checkout page.

function BookingSummaryAside({
  trip, rules, partySummary, hotelName, selectedHotelStars, ticketName,
  totalAmount, advanceAmount, costBreakdown, kids,
}) {
  return (
    <aside className="trip-summary">
      <div className="summary-heading">
        <span>YOUR TRIP</span>
        <h2>Booking Summary</h2>
      </div>

      <div className="summary-image">
        <img src={trip.image || FALLBACK_IMAGE} alt={trip.destination} />
        <div className="summary-image-overlay">
          <span>
            <FiMapPin />
            {trip.country || "India"}
          </span>
        </div>
      </div>

      <div className="summary-destination">
        <h3>{trip.destination || "Your Trip"}</h3>
        <p>{trip.country || "India"}</p>
      </div>

      <div className="summary-details">
        <div className="summary-detail">
          <FiCalendar />
          <div>
            <span>Travel Date</span>
            <strong>{formatTripDate(trip.date)}</strong>
          </div>
        </div>

        <div className="summary-detail">
          <FiClock />
          <div>
            <span>Duration</span>
            <strong>
              {trip.days || 1} {Number(trip.days) === 1 ? "Day" : "Days"}
            </strong>
          </div>
        </div>

        <div className="summary-detail">
          <FiUsers />
          <div>
            <span>Travellers</span>
            <strong>{partySummary}</strong>
          </div>
        </div>

        <div className="summary-detail">
          <FiHome />
          <div>
            <span>Hotel</span>
            <strong>
              {hotelName}{selectedHotelStars ? ` · ${"★".repeat(selectedHotelStars)}` : ""}
            </strong>
            <small>{Number(trip.days) === 1 ? "No overnight stay" : `${trip.rooms || 1} × ${(trip.hotel?.rooms || []).find((room) => room.id === trip.roomTypeId)?.label || "room"} · ${trip.mealPlan || trip.hotel?.mealPlan || "Room only"}`}</small>
          </div>
        </div>

        {(trip.pickup?.ownTransport || trip.pickup?.cityName) && (
          <div className="summary-detail">
            <FiNavigation />
            <div>
              <span>Pickup</span>
              <strong>{trip.pickup.ownTransport ? "Own travel" : `From ${trip.pickup.cityName}`}</strong>
              {!trip.pickup.ownTransport && trip.pickup.address?.line && (
                <small>
                  {[trip.pickup.address.line, trip.pickup.address.landmark, trip.pickup.address.pincode ? `PIN ${trip.pickup.address.pincode}` : ""].filter(Boolean).join(" · ")}
                  {trip.pickup.contactPhone ? ` · ${trip.pickup.contactPhone}` : ""}
                </small>
              )}
            </div>
          </div>
        )}

        <div className="summary-detail">
          <FiNavigation />
          <div>
            <span>Ticket</span>
            <strong>{trip.pickup?.ownTransport ? "Own travel" : ticketName}</strong>
          </div>
        </div>
        {!trip.pickup?.ownTransport && (
          <>
            <div className="summary-detail">
              <FiNavigation />
              <div><span>Going</span><strong>{trip.outbound?.date ? formatTripDate(trip.outbound.date) : formatTripDate(trip.date)} · {trip.outbound?.departTime || "Time not listed"} → {trip.outbound?.arriveTime || "Time not listed"}{(optionalNumber(trip.outbound?.arriveDayOffset) ?? 0) > 0 ? ` · arrives ${formatTripDate(addTripDays(trip.outbound?.date || trip.date, trip.outbound.arriveDayOffset))}` : ""}</strong>{trip.outbound?.reportPoint && <small>Report at {trip.outbound.reportPoint}</small>}</div>
            </div>
            <div className="summary-detail">
              <FiNavigation />
              <div><span>Return</span><strong>{trip.return?.date ? formatTripDate(trip.return.date) : formatTripDate(trip.date)} · {trip.return?.departTime || "Time not listed"} → {trip.return?.arriveTime || "Time not listed"}{(optionalNumber(trip.return?.arriveDayOffset) ?? 0) > 0 ? ` · arrives ${formatTripDate(addTripDays(trip.return?.date || trip.date, trip.return.arriveDayOffset))}` : ""}</strong>{trip.return?.reportPoint && <small>Report at {trip.return.reportPoint}</small>}</div>
            </div>
          </>
        )}
        {Array.isArray(trip.foodSelections) && trip.foodSelections.length > 0 && <div className="summary-detail"><FiCheck /><div><span>Food selections</span><strong>{foodSelectionNames(trip.hotel, trip.foodSelections).join(", ") || "Selected"}</strong></div></div>}
      </div>

      <div className="summary-divider" />

      <div className="summary-price">
        <span>Trip Total</span>
        <strong>{formatPrice(totalAmount)}</strong>
      </div>

      {advanceAmount > 0 && (
        <div className="summary-party-cost">
          <div><span>Advance, paid now</span><strong>{formatPrice(advanceAmount)}</strong></div>
          <div><span>Balance, after confirmation</span><strong>{formatPrice(Math.max(0, Number(totalAmount) - advanceAmount))}</strong></div>
        </div>
      )}

      {costBreakdown && (
        <div className="summary-party-cost">
          <div><span>Stay · {costBreakdown.rooms} room{costBreakdown.rooms === 1 ? "" : "s"}</span><strong>{formatPrice(costBreakdown.stay)}</strong></div>
          <div><span>Transport · going</span><strong>{formatPrice(costBreakdown.transportOutbound)}</strong></div>
          <div><span>Transport · return</span><strong>{formatPrice(costBreakdown.transportReturn)}</strong></div>
          {costBreakdown.doorPickup > 0 && <div><span>Door pickup</span><strong>{formatPrice(costBreakdown.doorPickup)}</strong></div>}
          <div><span>Food</span><strong>{formatPrice(costBreakdown.food)}</strong></div>
          <div><span>Activities</span><strong>{formatPrice(costBreakdown.activities)}</strong></div>
          <div><span>Adult share</span><strong>{formatPrice(costBreakdown.adults)}</strong></div>
          {kids > 0 && <div><span>Kids' share</span><strong>{formatPrice(costBreakdown.kids)}</strong></div>}
        </div>
      )}

      <div className="summary-included">
        <FiCheck />
        <span>Trip price included</span>
      </div>

      <div className="summary-included">
        <FiCheck />
        <span>Secure payment</span>
      </div>

      <div className="summary-included">
        <FiCheck />
        <span>Confirmed after our team approves it</span>
      </div>
    </aside>
  );
}


// CheckoutHeader.jsx — back button, title, secure label and the 3-step progress bar of the checkout page.

function CheckoutHeader({ onBack }) {
  return (
    <>
      <header className="checkout-header">
        <button type="button" className="checkout-back" onClick={onBack}>
          <FiArrowLeft />
          Back
        </button>

        <div className="checkout-title">
          <span>TRIPPER CHECKOUT</span>
          <h1>Complete your booking</h1>
        </div>

        <div className="secure-label">
          <FiLock />
          Secure Checkout
        </div>
      </header>

      <div className="checkout-progress">
        <div className="progress-step active">
          <span>1</span>
          <p>Review</p>
        </div>
        <div className="progress-line active-line" />
        <div className="progress-step active">
          <span>2</span>
          <p>Verify &amp; pay</p>
        </div>
        <div className="progress-line" />
        <div className="progress-step">
          <span>3</span>
          <p>Approval</p>
        </div>
      </div>
    </>
  );
}


// TravellerDetailsForm.jsx — contact details, one row per traveller and special requests on the checkout page.
function TravellerDetailsForm({
  contact, phone, errors, travellerRows, travellerCount, specialRequests,
  onContactChange, onTravellerChange, onSpecialRequestsChange,
}) {
  return (
    <div className="traveller-details">
      <h3>Traveller details</h3>
      <p className="traveller-hint">The trip team uses these to arrange your stay and tickets.</p>
      <div className="form-grid">
        <div className="form-field">
          <label>Main traveller name</label>
          <input value={contact.name} onChange={onContactChange("name")} maxLength={80} autoComplete="name" />
          {errors.contact_name && <small className="field-error">{errors.contact_name}</small>}
        </div>
        <div className="form-field">
          <label>Mobile number</label>
          <input value={phone || "Verify your number above"} readOnly aria-readonly="true" />
          <small className="checkout-hint">Verified by OTP. To use another number, verify it above.</small>
        </div>
        <div className="form-field">
          <label>Email</label>
          <input type="email" value={contact.email} onChange={onContactChange("email")} maxLength={120} autoComplete="email" />
          <small className="checkout-hint">Used only to send you booking updates. It is not verified.</small>
          {errors.contact_email && <small className="field-error">{errors.contact_email}</small>}
        </div>
        <div className="form-field">
          <label>City</label>
          <input value={contact.city} onChange={onContactChange("city")} maxLength={80} />
        </div>
        <div className="form-field full-field">
          <label>Address (optional)</label>
          <input value={contact.address} onChange={onContactChange("address")} maxLength={250} autoComplete="street-address" />
        </div>
        <div className="form-field">
          <label>Emergency contact name (optional)</label>
          <input value={contact.emergencyName} onChange={onContactChange("emergencyName")} maxLength={80} />
        </div>
        <div className="form-field">
          <label>Emergency contact phone (optional)</label>
          <input value={contact.emergencyPhone} onChange={onContactChange("emergencyPhone")} maxLength={30} inputMode="tel" />
        </div>
      </div>

      <h4>Who is travelling ({travellerCount})</h4>
      {travellerRows.map((row, index) => (
        <div className="traveller-row" key={index}>
          <span className="traveller-number">{index + 1}</span>
          <input placeholder="Full name" value={row.name} maxLength={80} onChange={(event) => onTravellerChange(index, "name", event.target.value)} />
          <input placeholder="Age" inputMode="numeric" value={row.age} onChange={(event) => onTravellerChange(index, "age", event.target.value.replace(/\D/g, "").slice(0, 3))} />
          <select value={row.gender} onChange={(event) => onTravellerChange(index, "gender", event.target.value)}>
            <option value="">Gender</option>
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
          </select>
          {errors[`traveller_${index}`] && <small className="field-error traveller-error">{errors[`traveller_${index}`]}</small>}
        </div>
      ))}

      <div className="form-field full-field">
        <label>Special requests (optional)</label>
        <textarea rows={3} maxLength={1000} value={specialRequests} onChange={(event) => onSpecialRequestsChange(event.target.value)} placeholder="Food preferences, accessibility needs, celebrations..." />
      </div>
    </div>
  );
}

