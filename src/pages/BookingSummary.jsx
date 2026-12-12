// BookingSummary.jsx - Trip checkout. Guest or logged-in customer -> mobile OTP -> real booking record -> real payment gateway.
//   * The booking is saved on the server as "Awaiting payment". Only a gateway-verified payment moves it on.
//   * After the advance is paid the booking waits for our team ("Awaiting admin approval"). It is NEVER confirmed here.
//   * Guest checkout creates the account as soon as the phone code is checked, so the guest gets a dashboard.
//     An account that already uses the email is not touched: the guest still pays as a guest.
import { useCallback, useEffect, useMemo, useState } from "react";
import { optionalNumber } from "../../shared/migratePlaces.js";
import { bedPlaces, bestRoomSetup, describeBeds, roomBeds, roomQuote } from "../../shared/planner/beds.js";
import { selectedRoom } from "../../shared/planner/pricing.js";
import { activityQuote } from "../../shared/planner/tickets.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiLock, FiShield, FiCheck, FiClock, FiUser, FiLogIn, FiRefreshCw } from "react-icons/fi";

import "./BookingSummary.css";
import "./CheckoutFlow.css";

import OtpVerify from "../components/OtpVerify";
import BackButton from "../components/BackButton";
import { usePayBooking, PayMessages } from "../components/PayBooking";
import { bookingActions } from "../services/accountService";
import { API_MODE } from "../services/api";
import { statusInfo } from "../services/bookingStatus";
import { tripDraftService } from "../services/tripService";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import {
  checkTrip,
  getBudgetCap,
  getPartyUnits,
  estimateTripCost,
  isPlannable,
} from "../services/plannerService.js";
import { formatTripDate } from "../services/format";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=90";

const addTripDays = (value, days = 0) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + Math.max(0, Number(days) || 0));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// Not the same as utils/format.js (shows the zero amount for anything that is not a number), so it stays local.
import { currencySymbol } from "../services/siteSettings.js";
const formatPrice = (value) => {
  const number = Number(value || 0);
  if (!number) return `${currencySymbol()}0`;
  return `${currencySymbol()}${number.toLocaleString("en-IN")}`;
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
  budget: trip.budget || "",
  totalBudget: totalAmount,
  travelType: trip.travelType || "Solo",
  stay: trip.stay || "Any",
  transport: trip.pickup?.ownTransport ? "Any" : (trip.transport || "Any"),
  transportOption: trip.pickup?.ownTransport ? undefined : (trip.transportOption || undefined),
  transportName: trip.pickup?.ownTransport ? "" : (trip.transportName || trip.outbound?.name || ""),
  transportClass: trip.pickup?.ownTransport ? "" : (trip.transportClass || trip.outbound?.className || ""),
  transportPrice: trip.pickup?.ownTransport ? 0 : (optionalNumber(trip.transportPrice) ?? 0),
  rooms: optionalNumber(trip.rooms),
  extraBeds: optionalNumber(trip.extraBeds),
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

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useBookingCheckout() {
  const navigate = useNavigate();
  const { customer, loading: authLoading, refresh: refreshAuth } = useAuth();
  const { publishedDestinations } = useDestinations();
  const { rules, error: rulesError } = usePlannerRules();
  const payment = usePayBooking();

  const [trip, setTrip] = useState(null);
  const [tripDraftError, setTripDraftError] = useState("");
  const [loadedTripCustomerId, setLoadedTripCustomerId] = useState(undefined);
  const [hasLoadedTrip, setHasLoadedTrip] = useState(false);
  const tripLoading = authLoading || !hasLoadedTrip || loadedTripCustomerId !== (customer?.id || null);
  const destination = publishedDestinations.find((item) => item.id === trip?.destinationId);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [identity, setIdentity] = useState(""); // "" until a visitor who is not logged in picks "guest"
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [accountNote, setAccountNote] = useState(""); // what happened to the guest account
  const [otpKey, setOtpKey] = useState(0);
  const [booking, setBooking] = useState(null); // saved on the server, still unpaid
  const [paidBooking, setPaidBooking] = useState(null); // the booking after the server verified the payment
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [policyChecks, setPolicyChecks] = useState({
    privacy: false,
    terms: false,
    refund: false,
  });
  const allPoliciesAccepted = policyChecks.privacy && policyChecks.terms && policyChecks.refund;

  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [travellerRows, setTravellerRows] = useState([]);
  const [specialRequests, setSpecialRequests] = useState("");
  const adults = Math.max(1, Number(trip?.adults ?? trip?.travellers) || 1);
  const kids = Math.max(0, Number(trip?.kids) || 0);
  const kidAges = Array.isArray(trip?.kidAges) ? trip.kidAges : [];
  const travellerCount = adults + kids;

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
  // The draft keeps only the hotel id, so the room details come from the destination inventory.
  const stayHotel = useMemo(() => {
    if (!trip?.hotel) return null;
    const id = trip.hotel.id || trip.hotel;
    const found = (destination?.planner?.hotels || []).find((hotel) => String(hotel.id) === String(id));
    return found || (typeof trip.hotel === "object" ? trip.hotel : null);
  }, [destination, trip]);
  const stayParty = trip && getPartyUnits(trip, rules);
  const payAtVenue = stayParty && destination ? activityQuote(destination, trip, stayParty).payAtVenue : [];
  const stayRoom = selectedRoom(stayHotel, trip, stayParty);
  const stayBeds = stayRoom ? roomBeds(stayRoom) : null;
  const stayNights = Math.max(0, Number(trip?.days || 1) - 1);
  const stayRooms = optionalNumber(trip?.rooms) ?? (stayRoom && bestRoomSetup(stayHotel, [stayRoom], stayParty)?.count);
  const stayQuote = stayNights && stayRoom && stayParty
    ? roomQuote(stayHotel, stayRoom, stayParty, stayRooms, optionalNumber(trip?.extraBeds)) : null;
  const extraBeds = stayQuote?.extras ?? 0;
  const extraBedCharge = (stayQuote?.extraCost ?? 0) * stayNights;
  const budgetCap = getBudgetCap(trip?.budget || trip?.budgetPreference, rules);
  const withinBudget = Number.isFinite(totalAmount) && totalAmount <= budgetCap;
  const advancePercent = payment.config?.advancePercent || 30;
  const advanceAmount = booking ? Number(booking.advanceAmount) || 0 : advancePreview(totalAmount, advancePercent);

  const resetPhone = () => { setVerifiedPhone(""); setAccountNote(""); setOtpKey((key) => key + 1); };

  // A guest who checks the code gets the account at once, so the dashboard is one click away.
  // If the account cannot be made, the guest keeps the verified number and can still pay.
  const registerGuestAccount = useCallback(async (e164) => {
    setAccountNote("");
    try {
      const answer = await authService.guestSignup({ name: contact.name.trim(), email: contact.email.trim(), phone: e164 });
      await refreshAuth();
      if (answer?.created === false) setAccountNote("This number already had an account, so you are logged in.");
    } catch (cause) {
      setAccountNote(`${cause.message || "We could not create your account."} You can still pay as a guest.`);
    }
  }, [contact.name, contact.email, refreshAuth]);

  // The account needs a name and an email, so both must be filled before the code is sent.
  const guestBeforeSend = () => {
    if (contact.name.trim().length < 2) return "Enter your name above.";
    if (!EMAIL_FORMAT.test(contact.email.trim())) return "Enter a valid email address above.";
    return "";
  };

  const togglePolicy = (key) => {
    setPolicyChecks((prev) => ({ ...prev, [key]: !prev[key] }));
    setErrors((prev) => ({ ...prev, payment: "" }));
  };

  const refreshPaidStatus = useCallback(async () => {
    if (!paidBooking?.id) return;
    setRefreshingStatus(true);
    try {
      const latest = await bookingActions.getOwn(paidBooking.id);
      if (latest) setPaidBooking(latest);
    } catch {
      /* keep polling silently */
    } finally {
      setRefreshingStatus(false);
    }
  }, [paidBooking?.id]);

  useEffect(() => {
    if (!paidBooking?.id || paidBooking.status !== "Awaiting admin approval") return undefined;
    const timer = setInterval(() => {
      refreshPaidStatus();
    }, 4000);
    return () => clearInterval(timer);
  }, [paidBooking?.id, paidBooking?.status, refreshPaidStatus]);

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
    if (!allPoliciesAccepted) {
      return fail("Please agree to the Privacy Policy, Terms & Conditions, and Refund Policy before paying.");
    }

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
    totalAmount, withinBudget,
    stay: stayHotel && stayNights ? { hotel: stayHotel, room: stayRoom, rooms: stayRooms, beds: stayBeds, extraBeds, extraBedCharge, shared: stayQuote?.shared } : null,
    payAtVenue,
    contact, travellerRows, specialRequests, setSpecialRequests,
    changeContact, changeTraveller, errors, payment, saving, booking, paidBooking, advanceAmount, advancePercent,
    policyChecks, togglePolicy, allPoliciesAccepted,
    refreshPaidStatus, refreshingStatus,
    identity, setIdentity, phone, accountPhoneVerified, otpKey, setVerifiedPhone, resetPhone, checkStatus, discardSavedBooking, handlePay,
    accountNote, registerGuestAccount, guestBeforeSend,
    payDisabled: !API_MODE || saving || payment.busy || payment.unavailable || !isPlannable(destination) || (!booking && !withinBudget) || !phone || !allPoliciesAccepted,
  };
}

const BookingSummary = () => {
  const checkout = useBookingCheckout();
  const { navigate, rules, trip, errors, totalAmount, customer, booking, payment } = checkout;

  if (checkout.tripLoading) {
    return (
      <main className="booking-summary-page">
        <p role="status">Loading payment page...</p>
      </main>
    );
  }

  if (checkout.paidBooking) {
    if (checkout.paidBooking.status === "Awaiting admin approval") {
      return (
        <PaymentProcessingPopup
          booking={checkout.paidBooking}
          isGuest={!customer}
          refreshing={checkout.refreshingStatus}
          onRefresh={checkout.refreshPaidStatus}
        />
      );
    }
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
      <CheckoutHeader />

      <main className="checkout-layout checkout-layout-single">
        <section className="payment-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">TRIPPER PAYMENT</span>
              <h2>Complete your advance payment</h2>
              <p>Pay the advance securely now. Your booking is confirmed as soon as our team approves it.</p>
            </div>

            <div className="payment-security">
              <FiShield />
              <span>256-bit Secure</span>
            </div>
          </div>

          <div className="payment-amount-banner">
            <div>
              <span>Trip</span>
              <strong>{trip.destination || "Your Trip"}{trip.date ? ` · ${formatTripDate(trip.date)}` : ""}</strong>
            </div>
            <div>
              <span>Advance due now ({booking ? "saved" : `${checkout.advancePercent}%`})</span>
              <strong className="payment-amount-highlight">{formatPrice(checkout.advanceAmount)}</strong>
            </div>
          </div>

          {checkout.stay && (
            <div className="review-stay-card">
              <div className="review-stay-main">
                <span>Your stay</span>
                <strong>{checkout.stay.hotel.name || "Recommended stay"}</strong>
                <small>
                  {[
                    checkout.stay.room ? checkout.stay.room.label : "",
                    checkout.stay.rooms ? `${checkout.stay.rooms} room${checkout.stay.rooms === 1 ? "" : "s"}` : "",
                    checkout.stay.beds ? describeBeds(checkout.stay.beds) : "",
                    checkout.stay.beds ? `sleeps ${bedPlaces(checkout.stay.beds)}` : "",
                  ].filter(Boolean).join(" · ")}
                </small>
              </div>
              <div className={`review-stay-extra${checkout.stay.extraBeds > 0 ? " is-on" : ""}`}>
                <span>Extra beds</span>
                <strong>{checkout.stay.extraBeds}</strong>
                <small>
                  {checkout.stay.extraBeds === 0
                    ? checkout.stay.shared ? "Bed sharing included" : "No extra beds needed"
                    : checkout.stay.extraBedCharge > 0 ? `${formatPrice(checkout.stay.extraBedCharge)} for the stay` : "Free"}
                </small>
              </div>
            </div>
          )}

          {!API_MODE && <p role="alert" className="field-error">Booking needs the server connection. Set VITE_API_URL and start the backend.</p>}
          {checkout.payAtVenue?.length > 0 && <p className="review-pay-at-venue">
            <strong>Pay at the venue</strong> · {checkout.payAtVenue.join(", ")}
          </p>}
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
                <div><span>Balance, after admin confirms</span><strong>{formatPrice(Math.max(0, (booking ? Number(booking.totalBudget) || totalAmount : totalAmount) - checkout.advanceAmount))}</strong></div>
              </div>

              <div className="policy-consent-box">
                <h3>Policies &amp; Agreements</h3>
                <p>Please read and accept all three policies before proceeding to payment.</p>

                <label className="policy-consent-item">
                  <input
                    type="checkbox"
                    checked={checkout.policyChecks.privacy}
                    onChange={() => checkout.togglePolicy("privacy")}
                  />
                  <span>
                    I have read and agree to the{" "}
                    <Link to="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</Link>
                  </span>
                </label>

                <label className="policy-consent-item">
                  <input
                    type="checkbox"
                    checked={checkout.policyChecks.terms}
                    onChange={() => checkout.togglePolicy("terms")}
                  />
                  <span>
                    I have read and agree to the{" "}
                    <Link to="/terms-and-conditions" target="_blank" rel="noreferrer">Terms &amp; Conditions</Link>
                  </span>
                </label>

                <label className="policy-consent-item">
                  <input
                    type="checkbox"
                    checked={checkout.policyChecks.refund}
                    onChange={() => checkout.togglePolicy("refund")}
                  />
                  <span>
                    I have read and agree to the{" "}
                    <Link to="/refund-policy" target="_blank" rel="noreferrer">Refund Policy</Link>
                  </span>
                </label>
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
              {checkout.phone && !checkout.allPoliciesAccepted && (
                <p className="checkout-hint">Tick all three policy checkboxes above to enable payment.</p>
              )}

              <div className="payment-note">
                <FiShield />
                <span>You pay on the payment provider&apos;s secure window. We never see or store your card, UPI or bank details.</span>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
};

export default BookingSummary;

// CheckoutIdentity: who is booking. Logged-in customer, or a guest who proves the mobile number by OTP. No account is created for a guest.
function CheckoutIdentity({ checkout }) {
  const location = useLocation();
  const { customer, identity, setIdentity, phone, accountPhoneVerified, otpKey, booking, accountNote, guestBeforeSend, registerGuestAccount } = checkout;
  // A guest types the account name and email here, not in the booking form below.
  const showAccountFields = !customer || !customer.name || !customer.email;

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
            <small>Verify your mobile number with an OTP. Your account is created automatically.</small>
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
      <h3>{customer ? "Verify your mobile number" : "Verify your mobile number to continue"}</h3>
      <p className="traveller-hint">
        We text a 6-digit code. Enter your name and email here: we use them to create your free account, so this
        booking appears in your dashboard. You can change them later in your account.
      </p>
      {showAccountFields && (
        <div className="form-grid account-fields">
          <div className="form-field">
            <label htmlFor="checkout-name">Your name</label>
            <input
              id="checkout-name" value={checkout.contact.name} maxLength={80} autoComplete="name"
              onChange={checkout.changeContact("name")} placeholder="Full name"
            />
            {checkout.errors.contact_name && <small className="field-error">{checkout.errors.contact_name}</small>}
          </div>
          <div className="form-field">
            <label htmlFor="checkout-email">Email</label>
            <input
              id="checkout-email" type="email" value={checkout.contact.email} maxLength={120} autoComplete="email"
              onChange={checkout.changeContact("email")} placeholder="you@example.com"
            />
            <small className="checkout-hint">We use it only to send booking updates. It is not verified.</small>
            {checkout.errors.contact_email && <small className="field-error">{checkout.errors.contact_email}</small>}
          </div>
        </div>
      )}
      <OtpVerify
        key={otpKey}
        purpose="guest"
        initialPhone={customer?.phone || ""}
        lockPhone={Boolean(customer?.phone)}
        verifyLabel="Verify number"
        beforeSend={showAccountFields ? guestBeforeSend : undefined}
        onVerified={async (answer, e164) => {
          checkout.setVerifiedPhone(e164);
          if (!customer) await registerGuestAccount(e164);
        }}
      />
      {accountNote && !customer && <p className="otp-notice" role="status">{accountNote}</p>}
      {phone && !customer?.phone && !booking && (
        <button type="button" className="otp-link" onClick={checkout.resetPhone}>Use a different number</button>
      )}
      {!customer && !phone && (
        <button type="button" className="otp-link" onClick={() => setIdentity("")}>Back to booking options</button>
      )}
    </div>
  );
}

// PaymentProcessingPopup: shown while the advance is paid and waiting for admin confirmation.
function PaymentProcessingPopup({ booking, isGuest, refreshing, onRefresh }) {
  const navigate = useNavigate();
  const paid = Number(booking.amountPaid) || 0;
  const detailPath = isGuest ? `/booking-status/${booking.id}` : `/account/bookings/${booking.id}`;

  return (
    <div className="booking-summary-page">
      <div className="payment-processing-overlay" role="dialog" aria-modal="true" aria-labelledby="payment-processing-title">
        <div className="payment-processing-modal">
          <div className="payment-processing-spinner" aria-hidden="true">
            <span className="payment-processing-ring" />
            <FiClock />
          </div>

          <span className="payment-processing-badge">PAYMENT PROCESSING</span>
          <h1 id="payment-processing-title">Waiting for admin confirmation</h1>
          <p className="payment-processing-desc">
            Your advance payment of <strong>{formatPrice(paid)}</strong> has been received. Please wait while our admin team confirms your payment and finalizes your booking.
          </p>

          <div className="payment-processing-info">
            <div><span>Booking ID</span><strong>{booking.id}</strong></div>
            <div><span>Amount paid</span><strong>{formatPrice(paid)}</strong></div>
            {booking.transactionId && <div><span>Payment reference</span><strong>{booking.transactionId}</strong></div>}
            <div><span>Current status</span><strong>Awaiting admin approval</strong></div>
          </div>

          <p className="payment-processing-live" role="status">
            <span className="payment-processing-dot" aria-hidden="true" />
            Checking automatically for confirmation...
          </p>

          <div className="payment-processing-actions">
            <button type="button" className="payment-processing-refresh" onClick={onRefresh} disabled={refreshing}>
              <FiRefreshCw className={refreshing ? "is-spinning" : ""} aria-hidden="true" />
              {refreshing ? "Checking..." : "Check status now"}
            </button>
            <button type="button" className="payment-processing-link" onClick={() => navigate(detailPath)}>
              View booking page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// CheckoutResult: shown once admin has confirmed/updated the booking.
function CheckoutResult({ booking, isGuest }) {
  const navigate = useNavigate();
  const info = statusInfo(booking);
  const paid = Number(booking.amountPaid) || 0;
  const isConfirmed = booking.status === "Confirmed";
  const heading = isConfirmed ? "Booking Confirmed!" : booking.status;
  const detailPath = isGuest ? `/booking-status/${booking.id}` : `/account/bookings/${booking.id}`;

  return (
    <div className="booking-summary-page">
      <div className="payment-success-card">
        <div className="success-hero">
          <div className="success-icon">
            <FiCheck />
          </div>
          <span className="success-label">{isConfirmed ? "PAYMENT CONFIRMED" : "BOOKING UPDATED"}</span>
          <h1>{heading}</h1>
          <p className="success-subtitle">
            {booking.destination || "Your Trip"}
            {booking.date ? ` · ${formatTripDate(booking.date)}` : ""}
          </p>
        </div>

        <div className="success-body">
          <p className="success-description">{info.explain}</p>

          <div className="success-details">
            <div><span>Booking ID</span><strong>{booking.id}</strong></div>
            <div><span>Status</span><strong className="success-status-pill">{booking.status}</strong></div>
            <div><span>Amount paid</span><strong>{formatPrice(paid)}</strong></div>
            {Number(booking.balanceDue) > 0 && <div><span>Balance due</span><strong>{formatPrice(booking.balanceDue)}</strong></div>}
            {booking.transactionId && <div><span>Payment reference</span><strong>{booking.transactionId}</strong></div>}
          </div>

          {Array.isArray(info.next) && info.next.length > 0 && (
            <div className="result-next-box">
              <h3>What happens next</h3>
              <ul className="result-next">
                {info.next.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
          )}

          {isGuest && (
            <p className="result-guest-note">
              You booked as a guest, so no account was created. You can open this booking again on this device, or log in
              with the same mobile number to see it in My Account.
            </p>
          )}

          <div className="success-actions">
            <button type="button" className="success-bookings-btn" onClick={() => navigate(detailPath)}>
              View booking details
            </button>
            <button type="button" className="success-home-btn" onClick={() => navigate("/")}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// CheckoutHeader — back button, title, secure label and the 3-step progress bar of the payment page.

function CheckoutHeader() {
  return (
    <>
      <header className="checkout-header">
        <BackButton to="/create-trip" tone="light" />

        <div className="checkout-title">
          <span>TRIPPER PAYMENT</span>
          <h1>Complete your payment</h1>
        </div>

        <div className="secure-label">
          <FiLock />
          Secure Payment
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
          <label>Mobile number</label>
          <input value={phone || "Verify your number above"} readOnly aria-readonly="true" />
          <small className="checkout-hint">Verified by OTP. To use another number, verify it above.</small>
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

