// Booking.jsx - The customer booking list: booking actions (useMyBookings) plus the booking card UI.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiCalendar, FiNavigation, FiClock, FiMapPin, FiTrash2, FiUsers } from "react-icons/fi";

import "./Booking.css";

import BookingChat, { useUnreadChat } from "../components/BookingChat";
import { myBookingsService } from "../services/bookingService";
import { canRemove, formatRupees, statusInfo } from "../services/bookingStatus";
import "./account/AccountPages.css";
import { tripDraftService } from "../services/tripService";
import { useCollection, usePlannerRules } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { canEditPickup } from "../services/plannerService.js";
import { describePartyText, formatTripDate } from "../services/format";
import { FALLBACK_HOTEL_IMAGE } from "../services/createTripModel.js";
import { currencySymbol } from "../services/siteSettings.js";
import { describeBeds, extraBedPriceOf, roomBeds, roomQuote } from "../../shared/planner/beds.js";
import { selectedRoom } from "../../shared/planner/pricing.js";

const formatCurrency = (number) => {
  return `${currencySymbol()}${Number(number || 0).toLocaleString("en-IN")}`;
};

// What the booking holds for the stay: room type, beds and any extra beds the guest added.
const bookingStayLine = (booking) => {
  const rooms = Array.isArray(booking.hotel?.rooms) ? booking.hotel.rooms : [];
  const room = rooms.find((item) => item.id === booking.roomTypeId) || rooms[0] || null;
  const parts = [];
  if (Number(booking.rooms) > 0) parts.push(`${Number(booking.rooms)} × ${room?.label || "room"}`);
  if (room) parts.push(describeBeds(roomBeds(room)));
  return parts.join(" · ");
};

const bookingExtraBedText = (booking) => {
  const count = Math.max(0, Number(booking.extraBeds) || 0);
  if (!count) return "";
  const nights = Math.max(0, Number(booking.days || 1) - 1);
  const room = selectedRoom(booking.hotel, booking);
  const quote = room && roomQuote(booking.hotel, room, {
    adults: booking.adults ?? booking.travellers, kidAges: booking.kidAges,
  }, Number(booking.rooms), count);
  const charge = nights * (quote?.extraCost ?? count * extraBedPriceOf(booking.hotel));
  return `${count} extra bed${count === 1 ? "" : "s"}${charge > 0 ? ` · ${formatCurrency(charge)} for the stay` : " · free"}`;
};

const formatParty = (booking) => {
  const adults = Math.max(1, Number(booking.adults ?? booking.travellers) || 1);
  const kids = Math.max(0, Number(booking.kids) || 0);
  const kidAges = Array.isArray(booking.kidAges) ? booking.kidAges : [];
  return describePartyText(adults, kids, kidAges);
};

// The CreateTrip page reads the trip draft, so a booking is turned into one before opening it.
const bookingToTripDraft = (booking) => ({
  destinationId: booking.destinationId || "",
  destination: booking.destination || "",
  country: booking.country || "",
  date: booking.date || "",
  days: booking.days || 1,
  travellers: booking.travellers || 1,
  adults: booking.adults ?? booking.travellers ?? 1,
  kids: booking.kids || 0,
  kidAges: Array.isArray(booking.kidAges) ? booking.kidAges : [],
  timeOfDay: booking.timeOfDay || "",
  budget: booking.budget || "₹25,000 – ₹50,000",
  travelType: booking.travelType || "Solo",
  stay: booking.stay || "Any",
  transport: booking.transport || "Any",
  hotel: booking.hotel || null,
  image: booking.image || "",
  totalBudget: booking.totalBudget || 0,
  itinerary: Array.isArray(booking.itinerary) ? booking.itinerary : [],
  interests: Array.isArray(booking.interests) ? booking.interests : [],
  pickup: booking.pickup || (booking.pickupCityId || booking.pickupAddress
    ? {
        ownTransport: false,
        cityId: booking.pickupCityId || "",
        cityName: booking.pickupCity || "",
        address: booking.pickupAddress || { line: "", landmark: "", pincode: "" },
        pointId: "",
        contactPhone: booking.pickupContactPhone || "",
      }
    : undefined),
});

// The filters on the bookings page. Every booking has a real status from the server.
const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "pay", label: "To pay", test: (b) => b.status === "Awaiting payment" || (b.status === "Confirmed" && Number(b.balanceDue) > 0) },
  { id: "review", label: "In review", test: (b) => ["Payment received", "Awaiting admin approval", "Pending", "Cancellation requested"].includes(b.status) },
  { id: "confirmed", label: "Confirmed", test: (b) => b.status === "Confirmed" },
  { id: "closed", label: "Closed", test: (b) => ["Rejected", "Cancelled", "Refund pending", "Refunded"].includes(b.status) },
];

function useMyBookings() {
  const navigate = useNavigate();
  const { customer } = useAuth();
  const { rules } = usePlannerRules();
  const [chatOpen, setChatOpen] = useState("");
  const [filter, setFilter] = useState("all");
  const { counts: unread, refresh: refreshUnread } = useUnreadChat("customer");
  const { items: bookings, loading, error, reload } = useCollection(myBookingsService);

  const deleteBooking = async (bookingId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this booking?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      await myBookingsService.remove(bookingId);
    } catch (err) {
      console.error("Booking delete error:", err);
      alert(err.message);
    }
  };

  const viewTrip = async (booking) => {
    try {
      await tripDraftService.set(bookingToTripDraft(booking), customer?.id);
      navigate("/create-trip");
    } catch (error) {
      window.alert(error.message || "Could not open this trip.");
      navigate("/create-trip");
    }
  };

  const savePickup = async (bookingId, pickupData) => {
    await myBookingsService.updatePickup(bookingId, pickupData);
    await reload();
  };

  return { navigate, bookings, rules, loading, error, unread, refreshUnread, chatOpen, setChatOpen, deleteBooking, viewTrip, savePickup, filter, setFilter };
}

const Booking = () => {
  const { navigate, bookings, rules, loading, error, unread, refreshUnread, chatOpen, setChatOpen, deleteBooking, viewTrip, savePickup, filter, setFilter } =
    useMyBookings();
  const activeFilter = FILTERS.find((item) => item.id === filter) || FILTERS[0];
  const shown = bookings.filter(activeFilter.test);

  return (
    <main className="booking-page">
      <section className="booking-hero">
        <button type="button" className="booking-back-btn" onClick={() => navigate(-1)}>
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <div className="booking-hero-content">
          <span>TRAVELER ACCOUNT</span>
          <h1>My Bookings</h1>
          <p>Every trip you have booked or started, with its real status.</p>
        </div>

        <div className="booking-total-box">
          <strong>{bookings.length}</strong>
          <span>{bookings.length === 1 ? "Booking" : "Bookings"}</span>
        </div>
      </section>

      <section className="booking-content">
        {loading ? (
          <div className="booking-empty" role="status"><h2>Loading your bookings...</h2></div>
        ) : error ? (
          <div className="booking-empty" role="alert"><h2>{error}</h2></div>
        ) : bookings.length === 0 ? (
          <div className="booking-empty">
            <div className="booking-empty-icon">
              <FiCalendar />
            </div>
            <span>NO BOOKINGS</span>
            <h2>No trips booked yet</h2>
            <p>Plan a trip and pay the advance. Your booking will appear here with its status.</p>
            <button type="button" onClick={() => navigate("/trip-plan")}>
              Plan a Trip
              <FiNavigation />
            </button>
          </div>
        ) : (
          <div className="booking-list-page">
            <div className="account-filters" role="group" aria-label="Filter bookings">
              {FILTERS.map((item) => (
                <button key={item.id} type="button" className={filter === item.id ? "active" : ""} onClick={() => setFilter(item.id)}>
                  {item.label} ({bookings.filter(item.test).length})
                </button>
              ))}
            </div>
            {shown.length === 0 && <p className="account-empty">No bookings in this group.</p>}
            {shown.map((booking, index) => (
              <BookingCard
                key={booking.id || `${booking.destination}-${index}`}
                booking={booking}
                rules={rules}
                index={index}
                chatOpen={chatOpen === booking.id}
                unreadCount={unread[booking.id]}
                onToggleChat={() => setChatOpen(chatOpen === booking.id ? "" : booking.id)}
                onReadChat={refreshUnread}
                onSavePickup={(pickupData) => savePickup(booking.id, pickupData)}
                onView={() => viewTrip(booking)}
                onDelete={() => deleteBooking(booking.id)}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Booking;

// BookingCard.jsx — one confirmed trip card (image, facts, hotel, transport, chat, actions) on the My Bookings page.

function BookingCard({
  booking, rules, index, chatOpen, unreadCount, onToggleChat, onReadChat, onSavePickup, onView, onDelete,
}) {
  const info = statusInfo(booking);
  const ownTransport = Boolean(booking.pickup?.ownTransport);
  const pickupCity = ownTransport ? "" : (booking.pickupCity || booking.pickup?.cityName || "");
  const addr = booking.pickupAddress || booking.pickup?.address || {};
  const phone = booking.pickupContactPhone || booking.pickup?.contactPhone || "";
  const hasDoor = !ownTransport && Boolean(addr.line || booking.outbound?.pickupType === "door" || booking.return?.pickupType === "door");
  const editState = canEditPickup(booking, rules);
  const [editingPickup, setEditingPickup] = useState(false);
  const [line, setLine] = useState(addr.line || "");
  const [landmark, setLandmark] = useState(addr.landmark || "");
  const [pincode, setPincode] = useState(addr.pincode || "");
  const [contactPhone, setContactPhone] = useState(phone);
  const [pickupError, setPickupError] = useState("");
  const [savingPickup, setSavingPickup] = useState(false);

  const openEdit = () => {
    setLine(addr.line || "");
    setLandmark(addr.landmark || "");
    setPincode(addr.pincode || "");
    setContactPhone(phone);
    setPickupError("");
    setEditingPickup(true);
  };

  const handleSavePickup = async (event) => {
    event.preventDefault();
    const trimmedLine = line.trim();
    const trimmedLandmark = landmark.trim();
    const trimmedPin = pincode.trim();
    const trimmedPhone = contactPhone.trim();
    if (trimmedLine.length < 10 || trimmedLine.length > 200) {
      setPickupError("Pickup address line must be 10 to 200 characters.");
      return;
    }
    if (trimmedLandmark.length > 100) {
      setPickupError("Pickup landmark must be up to 100 characters.");
      return;
    }
    if (!/^\d{6}$/.test(trimmedPin)) {
      setPickupError("Pickup PIN code must be 6 digits.");
      return;
    }
    if (!/^[+\d][\d\s()-]{6,20}$/.test(trimmedPhone)) {
      setPickupError("Enter a valid pickup contact phone number.");
      return;
    }
    setSavingPickup(true);
    setPickupError("");
    try {
      await onSavePickup({
        address: { line: trimmedLine, landmark: trimmedLandmark, pincode: trimmedPin },
        contactPhone: trimmedPhone,
      });
      setEditingPickup(false);
    } catch (err) {
      setPickupError(err.message || "Could not update pickup details.");
    } finally {
      setSavingPickup(false);
    }
  };

  return (
    <article className="booking-page-card">
      <div className="booking-page-image">
        <img
          src={booking.hotel?.image || booking.image || FALLBACK_HOTEL_IMAGE}
          alt={booking.destination || "Travel destination"}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_HOTEL_IMAGE;
          }}
        />
        <div className="booking-image-overlay" />
        <span className={`booking-status tone-${info.tone}`}>
          {String(booking.status || "Pending").toUpperCase()}
        </span>
        <div className="booking-destination">
          <span>{booking.country || "Travel"}</span>
          <h2>{booking.destination || "Your Trip"}</h2>
        </div>
      </div>

      <div className="booking-page-details">
        <div className="booking-number">
          BOOKING {booking.id || `#${String(index + 1).padStart(2, "0")}`}
        </div>

        <div className="booking-info-grid">
          <div className="booking-info-item">
            <div className="booking-info-icon"><FiCalendar /></div>
            <div>
              <small>TRAVEL DATE</small>
              <strong>{formatTripDate(booking.date)}</strong>
            </div>
          </div>

          <div className="booking-info-item">
            <div className="booking-info-icon"><FiClock /></div>
            <div>
              <small>DURATION</small>
              <strong>
                {booking.days || 1} {Number(booking.days || 1) === 1 ? "Day" : "Days"}
              </strong>
            </div>
          </div>

          <div className="booking-info-item">
            <div className="booking-info-icon"><FiUsers /></div>
            <div>
              <small>TRAVELLERS</small>
              <strong>{formatParty(booking)}</strong>
              {booking.timeOfDay && <small>Arrival: {booking.timeOfDay}</small>}
            </div>
          </div>

          <div className="booking-info-item">
            <div className="booking-info-icon"><FiNavigation /></div>
            <div>
              <small>TOTAL BUDGET</small>
              <strong>{formatCurrency(booking.totalBudget)}</strong>
              {Number(booking.amountPaid) > 0 && <small>Paid {formatRupees(booking.amountPaid)}</small>}
            </div>
          </div>
        </div>

        {booking.hotel && (
          <div className="booking-hotel">
            <img
              src={booking.hotel.image || FALLBACK_HOTEL_IMAGE}
              alt={booking.hotel.name || "Hotel"}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_HOTEL_IMAGE;
              }}
            />
            <div className="booking-hotel-info">
              <small>YOUR STAY</small>
              <h3>{booking.hotel.name || "Recommended Stay"}</h3>
              <p>{booking.hotel.type || "Hotel"}</p>
              {bookingStayLine(booking) && <p className="booking-hotel-room">{bookingStayLine(booking)}</p>}
              {bookingExtraBedText(booking) && <p className="booking-hotel-room">{bookingExtraBedText(booking)}</p>}
            </div>
            <div className="booking-hotel-price">
              <small>FROM</small>
              <strong>{booking.hotel.price || `${currencySymbol()}0`}</strong>
              <span>/ night</span>
            </div>
          </div>
        )}

        {(booking.transportName || booking.transport) && (
          <p className="booking-ticket-line">
            <strong>Transport:</strong>{" "}
            {ownTransport
              ? "Own travel"
              : [booking.transportName || booking.transport, booking.transportClass].filter(Boolean).join(" · ")}
          </p>
        )}

        {!ownTransport && (booking.outbound?.reportPoint || booking.return?.reportPoint) && (
          <p className="booking-ticket-line">
            <strong>Report at:</strong>{" "}
            {[
              booking.outbound?.reportPoint ? `Going — ${booking.outbound.reportPoint}` : "",
              booking.return?.reportPoint ? `Return — ${booking.return.reportPoint}` : "",
            ].filter(Boolean).join(" · ")}
          </p>
        )}

        {(ownTransport || pickupCity || hasDoor) && (
          <div className="booking-pickup-box">
            <div className="booking-pickup-head">
              <div>
                <strong>Pickup:</strong>{" "}
                <span>{ownTransport ? "Own travel" : pickupCity ? `From ${pickupCity}` : "Door pickup"}</span>
                {booking.pickupConfirmed && <span className="booking-pickup-badge">Confirmed</span>}
              </div>
              {hasDoor && editState.ok && !editingPickup && (
                <button type="button" className="booking-pickup-edit-btn" onClick={openEdit}>
                  Edit pickup details
                </button>
              )}
            </div>
            {hasDoor && !editingPickup && (
              <div className="booking-pickup-details">
                <p>
                  {[addr.line, addr.landmark, addr.pincode ? `PIN ${addr.pincode}` : ""].filter(Boolean).join(" · ")}
                  {phone ? ` · ${phone}` : ""}
                </p>
                {!editState.ok && (
                  <small className="booking-pickup-locked">Contact support to change pickup details.</small>
                )}
              </div>
            )}
            {hasDoor && editingPickup && (
              <form className="booking-pickup-form" onSubmit={handleSavePickup}>
                {pickupCity && <small className="booking-pickup-city">City: {pickupCity}</small>}
                <input
                  type="text"
                  value={line}
                  maxLength={200}
                  placeholder="Address line (10–200 chars)"
                  onChange={(e) => setLine(e.target.value)}
                />
                <div className="booking-pickup-row">
                  <input
                    type="text"
                    value={landmark}
                    maxLength={100}
                    placeholder="Landmark (optional)"
                    onChange={(e) => setLandmark(e.target.value)}
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    placeholder="6-digit PIN"
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                  <input
                    type="tel"
                    maxLength={20}
                    value={contactPhone}
                    placeholder="Contact phone"
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
                {pickupError && <small className="booking-pickup-err" role="alert">{pickupError}</small>}
                <div className="booking-pickup-actions">
                  <button type="submit" disabled={savingPickup}>
                    {savingPickup ? "Saving..." : "Save pickup"}
                  </button>
                  <button type="button" onClick={() => setEditingPickup(false)} disabled={savingPickup}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="booking-chat-wrap">
          <button type="button" className="booking-chat-toggle" onClick={onToggleChat}>
            {chatOpen ? "Hide chat" : "Chat with trip team"}
            {unreadCount > 0 && <span className="chat-badge">{unreadCount}</span>}
          </button>
          {chatOpen && (
            <BookingChat bookingId={booking.id} role="customer" onRead={onReadChat} />
          )}
        </div>

        <div className="booking-page-bottom">
          <div className="booking-status-text">
            <strong>{booking.status}</strong>
            <span>{info.explain}</span>
          </div>

          <div className="booking-actions">
            <Link className="booking-view-btn" to={`/account/bookings/${booking.id}`}>
              {info.action === "pay" ? "Pay advance" : info.action === "pay-balance" ? "Pay balance" : "Details"}
            </Link>
            <button type="button" className="booking-view-btn" onClick={onView}>
              View Trip
              <FiMapPin />
            </button>
            {canRemove(booking) && (
              <button type="button" className="booking-delete-btn" onClick={onDelete}>
                Delete
                <FiTrash2 />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
