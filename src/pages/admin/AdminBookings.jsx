// AdminBookings: Application module for pages/admin/AdminBookings.jsx.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BookingChat, { useUnreadChat } from "../../components/BookingChat";
import { DEFAULT_PLANNER_RULES, formatCsvCell, hotelStars } from "../../services/plannerService.js";
import { AsyncState, SearchSelect } from "../../components/SharedUi";
import { bookingsService } from "../../services/bookingService";
import { formatDate, formatMoney } from "../../services/format";
import { useCollection, useAction, usePlannerRules } from "../../hooks/useAsync";
import { useApiData } from "../../hooks/useApiData";
import { bookingDecisionService, adminNotificationService } from "../../services/adminOpsService";
import "./AdminBookings.css";

const Field = ({ label, value }) => (
  <div className="bd-field">
    <small>{label}</small>
    <strong>{value === undefined || value === null || value === "" ? "—" : value}</strong>
  </div>
);

const hasDoorPickup = (booking) => {
  if (!booking || booking.pickup?.ownTransport) return false;
  const addr = booking.pickupAddress || booking.pickup?.address || {};
  return Boolean(addr.line || booking.outbound?.pickupType === "door" || booking.return?.pickupType === "door");
};

const pickupFromLabel = (booking) => {
  if (booking?.pickup?.ownTransport) return "Own travel";
  return booking?.pickupCity || booking?.pickup?.cityName || "—";
};

const dateTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

// Everything about one booking + the chat with the customer

// ---------- status filters for the list ----------
// ?status= in the address uses these keys. "Awaiting approval" covers the three rows that are
// waiting for an administrator: the current one and the two older labels.
const AWAITING_APPROVAL = ["Awaiting admin approval", "Payment received", "Pending"];
const STATUS_TABS = [
  { key: "all", label: "All", empty: "", match: () => true },
  { key: "payment", label: "Awaiting payment", empty: "awaiting payment", match: (booking) => booking.status === "Awaiting payment" },
  { key: "approval", label: "Awaiting approval", empty: "awaiting approval", match: (booking) => AWAITING_APPROVAL.includes(booking.status) },
  { key: "confirmed", label: "Confirmed", empty: "confirmed", match: (booking) => booking.status === "Confirmed" },
  { key: "cancellation", label: "Cancellation requests", empty: "with a cancellation request", match: (booking) => booking.status === "Cancellation requested" },
  { key: "refunds", label: "Refunds", empty: "with a refund", match: (booking) => booking.status === "Refund pending" || ["pending", "processing", "failed"].includes(booking.refund?.status) },
  { key: "refunded", label: "Refunded", empty: "refunded", match: (booking) => booking.status === "Refunded" },
  { key: "closed", label: "Cancelled / Rejected", empty: "cancelled or rejected", match: (booking) => ["Cancelled", "Rejected"].includes(booking.status) },
];
const STATUS_TONE = {
  Confirmed: "good", Refunded: "good",
  Rejected: "bad", Cancelled: "bad",
  "Awaiting admin approval": "warn", "Payment received": "warn", "Cancellation requested": "warn", "Refund pending": "warn", Pending: "warn", "Awaiting payment": "warn",
};
// the list shows the stored status text; the tone comes from it (same tones as the dashboard)
const bookingTone = (status) => {
  if (status === "Confirmed") return "success";
  if (["Rejected", "Cancelled"].includes(status)) return "danger";
  if (status === "Refunded") return "info";
  if (["Awaiting payment", "Payment received", "Pending", "Awaiting admin approval", "Cancellation requested", "Refund pending"].includes(status)) return "warning";
  return "neutral";
};
const paymentTone = (paymentStatus) => {
  if (paymentStatus === "Fully paid") return "success";
  if (paymentStatus === "Advance paid") return "info";
  if (paymentStatus === "Refund pending") return "warning";
  return "neutral";
};
const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// ---------- decisions: approve / reject / cancellation / refund ----------
// The server decides what is allowed from each status (POST /api/bookings/:id/decision).
// Nothing here marks a refund complete: "Refunded" is set only after the payment gateway confirms it.
function BookingDecisionPanel({ booking, onChanged }) {
  const status = booking.status;
  const paid = Number(booking.amountPaid) || 0;
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState({ type: "", text: "" });

  const canDecide = ["Awaiting admin approval", "Payment received", "Pending"].includes(status);
  const cancellation = status === "Cancellation requested";
  const refundPending = status === "Refund pending";
  const takesRefund = canDecide || cancellation; // reject / approve-cancellation can refund up to what was paid

  const decide = async (action, confirmText, doneText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const body = { action, note: note.trim() };
    if ((action === "reject" || action === "approve-cancellation") && String(refundAmount).trim() !== "") {
      const amount = Number(refundAmount);
      if (!Number.isFinite(amount) || amount < 0 || amount > paid) {
        setResult({ type: "error", text: `Refund must be between ${rupees(0)} and ${rupees(paid)}.` });
        return;
      }
      body.refundAmount = Math.round(amount);
    }
    setBusy(action);
    setResult({ type: "", text: "" });
    try {
      await bookingDecisionService.decide(booking.id, body);
      setResult({ type: "ok", text: doneText });
      setNote("");
      setRefundAmount("");
      await onChanged();
    } catch (cause) {
      setResult({ type: "error", text: cause.message || "Could not save the decision." });
    } finally {
      setBusy("");
    }
  };

  const refund = booking.refund || null;

  return (
    <div className="bookings-panel bookings-decision-panel">
      <h3>Booking decision</h3>
      <p>
        Status: <span className={`bookings-pill ${STATUS_TONE[status] || ""}`}>{status}</span>
        {" "}· Paid {rupees(paid)}{booking.balanceDue > 0 ? ` · Balance due ${rupees(booking.balanceDue)}` : ""}
      </p>

      {refund && (
        <p>
          Refund: {rupees(refund.amount)} - <strong>{refund.status === "done" ? "confirmed by the payment gateway" : refund.status === "processing" ? "sent to the gateway, waiting for its confirmation" : refund.status === "failed" ? "the gateway reported a failure (you can send it again)" : "approved, not sent yet"}</strong>
          {refund.reason ? ` · ${refund.reason}` : ""}
        </p>
      )}

      {!canDecide && !cancellation && !refundPending && (
        <p className="bookings-hint">No decision is needed while a booking is "{status}".</p>
      )}

      {(canDecide || cancellation || refundPending) && (
        <div className="bookings-actions">
          <label>
            Note (shown in the customer's timeline)
            <input type="text" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </label>
          {takesRefund && paid > 0 && (
            <label>
              Refund amount (optional, 0 to {rupees(paid)})
              <input type="number" min="0" max={paid} step="1" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder={`Full ${rupees(paid)}`} />
            </label>
          )}
        </div>
      )}

      <div className="bookings-actions">
        {canDecide && (
          <>
            <button type="button" className="bookings-btn good" disabled={Boolean(busy)} onClick={() => decide("approve", "Approve and confirm this booking?", "Booking approved. The customer is notified by email and in their dashboard.")}>Approve booking</button>
            <button type="button" className="bookings-btn bad" disabled={Boolean(busy)} onClick={() => decide("reject", `Reject this booking? ${paid > 0 ? "The customer's payment will be queued for refund." : ""}`, "Booking rejected.")}>Reject booking</button>
          </>
        )}
        {cancellation && (
          <>
            <button type="button" className="bookings-btn bad" disabled={Boolean(busy)} onClick={() => decide("approve-cancellation", "Approve this cancellation?", "Cancellation approved.")}>Approve cancellation</button>
            <button type="button" className="bookings-btn plain" disabled={Boolean(busy)} onClick={() => decide("reject-cancellation", "Decline this cancellation request? The booking stays active.", "Cancellation request declined. The booking stays active.")}>Reject cancellation</button>
          </>
        )}
        {refundPending && (
          <button type="button" className="bookings-btn" disabled={Boolean(busy)} onClick={() => decide("mark-refunded", `Send a refund of ${rupees(refund?.amount)} to the payment gateway?`, "Refund sent to the payment gateway. The booking becomes Refunded only after the gateway confirms it.")}>
            Send refund to payment gateway
          </button>
        )}
      </div>

      {refundPending && (
        <p className="bookings-hint">
          This only starts the refund at the payment gateway. The booking stays "Refund pending" and becomes "Refunded" automatically when the gateway confirms it.
          If the gateway reports a failure you can send it again.
        </p>
      )}
      {result.text && <p className={result.type === "ok" ? "bookings-ok" : "bookings-error"} role={result.type === "ok" ? "status" : "alert"}>{result.text}</p>}
    </div>
  );
}

// ---------- did the customer actually get the message? ----------
function NotificationStatus({ bookingId, refreshKey }) {
  const { data, loading, error, reload } = useApiData(() => adminNotificationService.list(bookingId), [bookingId, refreshKey]);
  const rows = Array.isArray(data) ? data : [];
  return (
    <div className="bookings-panel bookings-notification-status">
      <h3>Customer notifications</h3>
      {loading && <p role="status">Loading...</p>}
      {error && <p className="bookings-error" role="alert">{error} <button type="button" className="bookings-btn plain" onClick={reload}>Try again</button></p>}
      {!loading && !error && rows.length === 0 && <p className="bookings-hint">No notifications were sent for this booking yet.</p>}
      {rows.length > 0 && (
        <table className="bookings-mini-table">
          <thead><tr><th>When</th><th>Message</th><th>Email</th><th>SMS</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{dateTime(row.createdAt)}</td>
                <td>{row.title}</td>
                <td>
                  <span className={`bookings-pill ${row.emailStatus}`}>{row.emailStatus}</span>
                  {row.emailError ? <div className="bookings-error">{row.emailError}</div> : null}
                </td>
                <td>{row.smsSent ? "sent" : "not sent"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="bookings-hint">Customers always see these messages in their dashboard. "skipped" means no email was sent (for example no email provider is set up).</p>
    </div>
  );
}

function BookingDetails({ booking, onRead, focusChat, onChanged }) {
  const contact = booking.contact || {};
  const travellers = Array.isArray(booking.travellerDetails) ? booking.travellerDetails : [];
  const adults = Number(booking.adults ?? booking.travellers ?? 0);
  const kids = Number(booking.kids) || 0;
  const kidAges = Array.isArray(booking.kidAges) ? booking.kidAges : [];
  const hotel = booking.hotel && typeof booking.hotel === "object" ? booking.hotel : null;
  const itinerary = Array.isArray(booking.itinerary) ? booking.itinerary : [];
  const method = typeof booking.paymentMethod === "object" ? JSON.stringify(booking.paymentMethod) : booking.paymentMethod;
  const chatRef = useRef(null);
  const [notesKey, setNotesKey] = useState(0);
  const isActive = booking.isActive ?? booking.status !== "Cancelled";

  useEffect(() => {
    if (focusChat) chatRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusChat]);

  return (
    <div className="booking-detail-panel">
      <BookingDecisionPanel booking={booking} onChanged={async () => { await onChanged?.(); setNotesKey((k) => k + 1); }} />
      <NotificationStatus bookingId={booking.id} refreshKey={notesKey} />
      <div className="bd-grid">
        <section>
          <h3>Booked by</h3>
          <Field label="Account name" value={booking.customerName || "Guest (no account)"} />
          <Field label="Account email" value={booking.customerEmail} />
          <Field label="Account phone" value={booking.customerPhone} />
          <Field label="Customer ID" value={booking.customerId} />
        </section>
        <section>
          <h3>Contact given at checkout</h3>
          <Field label="Main traveller" value={contact.name} />
          <Field label="Phone" value={contact.phone} />
          <Field label="Email" value={contact.email} />
          <Field label="Address" value={[contact.address, contact.city].filter(Boolean).join(", ")} />
          <Field label="Emergency contact" value={[contact.emergencyName, contact.emergencyPhone].filter(Boolean).join(" · ")} />
        </section>
        <section>
          <h3>Booking</h3>
          <Field label="Booking ID" value={booking.id} />
          <Field label="Status" value={booking.status} />
          <Field label="Activity" value={isActive ? "Active" : "Inactive"} />
          <Field label="Booked at" value={dateTime(booking.bookedAt || booking.createdAt)} />
          <Field label="Payment" value={[booking.paymentStatus, method].filter(Boolean).join(" · ")} />
          <Field label="Transaction ID" value={booking.transactionId} />
          <Field label="Total" value={formatMoney(booking.totalBudget)} />
        </section>
        <section>
          <h3>Trip</h3>
          <Field label="Destination" value={[booking.destination, booking.country].filter(Boolean).join(", ")} />
          <Field label="Travel date" value={formatDate(booking.date)} />
          <Field label="Duration" value={booking.days ? `${booking.days} days` : ""} />
          <Field label="Travellers" value={booking.travellers} />
          <Field label="Adults" value={adults} />
          <Field label="Kids" value={kids} />
          {kids > 0 && <Field label="Kids' ages" value={kidAges.join(", ")} />}
          <Field label="Arrival" value={booking.timeOfDay} />
          <Field label="Travel type" value={booking.travelType} />
          <Field label="Budget range" value={booking.budget} />
          <Field label="Interests" value={(booking.interests || []).join(", ")} />
        </section>
        <section>
          <h3>Hotel</h3>
          <Field label="Name" value={hotel?.name} />
          <Field label="Stars / type" value={hotel ? `${hotelStars(hotel)} Star · ${hotel.type || "Hotel"}` : booking.stay} />
          <Field label="Price per person per day" value={hotel?.pricePerPersonPerDay ? formatMoney(hotel.pricePerPersonPerDay) : hotel?.pricePerNight ? formatMoney(hotel.pricePerNight) : hotel?.price} />
          {hotel?.image && <img className="bd-hotel-image" src={hotel.image} alt={hotel.name || "Hotel"} />}
        </section>
        <section>
          <h3>Transport &amp; Pickup</h3>
          <Field label="From" value={pickupFromLabel(booking)} />
          <Field label="Mode" value={booking.transport} />
          <Field label="Service" value={booking.transportName} />
          <Field label="Ticket class" value={booking.transportClass} />
          <Field label="Report at (going)" value={booking.outbound?.reportPoint} />
          <Field label="Report at (return)" value={booking.return?.reportPoint} />
          <Field label="Ticket price" value={booking.transportPrice ? formatMoney(booking.transportPrice) : ""} />
          {hasDoorPickup(booking) && (
            <>
              <Field label="Pickup address" value={booking.pickupAddress?.line || booking.pickup?.address?.line} />
              <Field label="Landmark" value={booking.pickupAddress?.landmark || booking.pickup?.address?.landmark} />
              <Field label="PIN code" value={booking.pickupAddress?.pincode || booking.pickup?.address?.pincode} />
              <Field label="Pickup phone" value={booking.pickupContactPhone || booking.pickup?.contactPhone} />
              <Field label="Pickup status" value={booking.pickupConfirmed ? "Confirmed" : "Unconfirmed"} />
              <button
                type="button"
                className="bd-copy-pickup"
                onClick={() => {
                  const addr = booking.pickupAddress || booking.pickup?.address || {};
                  const text = [
                    booking.customerName || booking.contact?.name || "Traveller",
                    booking.pickupContactPhone || booking.pickup?.contactPhone || "",
                    pickupFromLabel(booking),
                    addr.line || "",
                    addr.landmark || "",
                    addr.pincode ? `PIN ${addr.pincode}` : "",
                  ].filter(Boolean).join(" | ");
                  navigator.clipboard?.writeText(text).catch(() => {});
                }}
              >
                Copy pickup details
              </button>
            </>
          )}
        </section>
      </div>

      <h3>Travellers ({travellers.length || booking.travellers || 0})</h3>
      {travellers.length ? (
        <table className="bd-table">
          <thead><tr><th>#</th><th>Name</th><th>Age</th><th>Gender</th></tr></thead>
          <tbody>
            {travellers.map((person, index) => (
              <tr key={index}><td>{index + 1}</td><td>{person.name}</td><td>{person.age}</td><td>{person.gender || "—"}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p className="bd-empty">No traveller details were saved with this booking.</p>}

      <h3>Special requests</h3>
      <p className="bd-text">{booking.specialRequests || "None"}</p>

      <h3>Itinerary</h3>
      {itinerary.length ? (
        <div className="bd-itinerary">
          {itinerary.map((day) => (
            <div key={day.day}>
              <strong>Day {day.day}: {day.title}</strong>
              <ul>
                {(day.schedule || []).map((item, index) => (
                  <li key={index}>{[item.time, item.title, item.text].filter(Boolean).join(" — ")}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : <p className="bd-empty">No itinerary saved.</p>}

      {booking.unscheduled?.length > 0 && (
        <>
          <h3>Not scheduled</h3>
          <p className="bd-text">{booking.unscheduled.map((place) => `${place.name} (${place.interest})`).join(", ")}</p>
        </>
      )}

      <div ref={chatRef} className="booking-detail-chat">
        <h3>Chat with customer</h3>
        {booking.customerId
          ? <BookingChat bookingId={booking.id} role="admin" onRead={onRead} />
          : <p className="bd-empty">This booking was made by a guest, so chat is not available.</p>}
      </div>
    </div>
  );
}

export default function AdminBookings() {
  const { items: bookings, loading, error, reload } = useCollection(bookingsService);
  const { rules } = usePlannerRules();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  // ?status=payment|approval|confirmed|cancellation|refunds|refunded|closed opens a filtered list
  const [statusTab, setStatusTab] = useState(() => {
    const fromUrl = searchParams.get("status") || "all";
    return STATUS_TABS.some((item) => item.key === fromUrl) ? fromUrl : "all";
  });
  const { error: actionError, run } = useAction();
  // ?booking=<id> opens that booking's panel on load
  const [openId, setOpenId] = useState(() => searchParams.get("booking") || "");
  const [chatFocusId, setChatFocusId] = useState("");
  const { counts: unread, refresh: refreshUnread } = useUnreadChat("admin");

  // Pickup planner state
  const [ppFromDate, setPpFromDate] = useState("");
  const [ppToDate, setPpToDate] = useState("");
  const [ppCity, setPpCity] = useState("All");
  const [ppDest, setPpDest] = useState("All");
  const [ppConfirmFilter, setPpConfirmFilter] = useState("All");
  const [ppMissingFirst, setPpMissingFirst] = useState(false);
  const [ppEditId, setPpEditId] = useState("");
  const [ppLine, setPpLine] = useState("");
  const [ppLandmark, setPpLandmark] = useState("");
  const [ppPincode, setPpPincode] = useState("");
  const [ppPhone, setPpPhone] = useState("");

  const pickupCities = useMemo(
    () => (Array.isArray(rules?.pickupCities) ? rules.pickupCities : DEFAULT_PLANNER_RULES.pickupCities),
    [rules?.pickupCities]
  );

  const updateActive = (id, isActive) => run(() => bookingsService.updateActive(id, isActive));

  const togglePickupConfirmed = (booking) =>
    run(async () => {
      await bookingsService.updateAdminPickup(booking.id, { pickupConfirmed: !booking.pickupConfirmed });
      await reload();
    });

  const openPpEdit = (booking) => {
    const addr = booking.pickupAddress || booking.pickup?.address || {};
    setPpEditId(booking.id);
    setPpLine(addr.line || "");
    setPpLandmark(addr.landmark || "");
    setPpPincode(addr.pincode || "");
    setPpPhone(booking.pickupContactPhone || booking.pickup?.contactPhone || "");
  };

  const savePpEdit = (bookingId) =>
    run(async () => {
      await bookingsService.updateAdminPickup(bookingId, {
        address: { line: ppLine.trim(), landmark: ppLandmark.trim(), pincode: ppPincode.trim() },
        contactPhone: ppPhone.trim(),
      });
      setPpEditId("");
      await reload();
    });

  const deleteBooking = (id) => {
    if (window.confirm("Are you sure you want to delete this booking?")) {
      run(() => bookingsService.remove(id));
    }
  };
  const handleAction = (booking, action) => {
    if (action === "delete") {
      deleteBooking(booking.id);
      return;
    }
    setOpenId(booking.id);
    setChatFocusId(action === "chat" ? booking.id : "");
  };

  const activeTab = STATUS_TABS.find((item) => item.key === statusTab) || STATUS_TABS[0];
  const text = search.toLowerCase();
  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      (booking.customerName || "Guest").toLowerCase().includes(text) ||
      (booking.customerEmail || "").toLowerCase().includes(text) ||
      (booking.destination || "").toLowerCase().includes(text) ||
      String(booking.id).toLowerCase().includes(text);
    const isActive = booking.isActive ?? booking.status !== "Cancelled";
    const matchesCity =
      cityFilter === "All" ||
      (cityFilter === "__own__" && Boolean(booking.pickup?.ownTransport)) ||
      (!booking.pickup?.ownTransport && (booking.pickupCityId || booking.pickup?.cityId) === cityFilter);
    return matchesSearch &&
      matchesCity &&
      activeTab.match(booking) &&
      (statusFilter === "All" || (isActive ? "Active" : "Inactive") === statusFilter);
  });

  // the chosen tab is kept in the address, so a link can open the list already filtered
  const chooseStatus = (key) => {
    setStatusTab(key);
    const next = new URLSearchParams(searchParams);
    if (key === "all") next.delete("status");
    else next.set("status", key);
    setSearchParams(next, { replace: true });
  };

  const emptyMessage = bookings.length === 0
    ? "No bookings yet. Bookings made on the website appear here."
    : search.trim()
      ? "No bookings match your search"
      : statusTab !== "all"
        ? `No bookings ${activeTab.empty}.`
        : "No bookings match these filters";

  const todayStr = new Date().toISOString().slice(0, 10);
  const nowMs = new Date().getTime();
  const pickupBookings = useMemo(() => {
    const list = bookings.filter((b) => {
      if (!hasDoorPickup(b)) return false;
      if (b.status === "Cancelled" || b.isActive === false) return false;
      const dateStr = String(b.date || "");
      if (dateStr && dateStr < todayStr) return false;
      if (ppFromDate && dateStr < ppFromDate) return false;
      if (ppToDate && dateStr > ppToDate) return false;
      const cid = b.pickupCityId || b.pickup?.cityId || "";
      if (ppCity !== "All" && cid !== ppCity) return false;
      if (ppDest !== "All" && b.destination !== ppDest) return false;
      if (ppConfirmFilter === "Confirmed" && !b.pickupConfirmed) return false;
      if (ppConfirmFilter === "Unconfirmed" && b.pickupConfirmed) return false;
      return true;
    });
    const isMissingInfo = (b) => {
      const addr = b.pickupAddress || b.pickup?.address || {};
      const phone = b.pickupContactPhone || b.pickup?.contactPhone || "";
      return !String(addr.line || "").trim() || !String(phone).trim();
    };
    return [...list].sort((a, b) => {
      if (ppMissingFirst) {
        const ma = isMissingInfo(a) ? 0 : 1;
        const mb = isMissingInfo(b) ? 0 : 1;
        if (ma !== mb) return ma - mb;
      }
      return String(a.date || "9999-12-31").localeCompare(String(b.date || "9999-12-31"));
    });
  }, [bookings, todayStr, ppFromDate, ppToDate, ppCity, ppDest, ppConfirmFilter, ppMissingFirst]);

  const ppDestinations = useMemo(
    () => [...new Set(bookings.map((b) => b.destination).filter(Boolean))].sort(),
    [bookings]
  );

  const exportDriverCsv = () => {
    const header = ["Booking ID", "Trip Date", "Traveller", "Phone", "Pickup City", "Address", "Landmark", "PIN", "Destination", "Confirmed"];
    const rows = pickupBookings.map((b) => {
      const addr = b.pickupAddress || b.pickup?.address || {};
      const phone = b.pickupContactPhone || b.pickup?.contactPhone || b.contact?.phone || "";
      return [
        b.id,
        b.date || "",
        b.customerName || b.contact?.name || "Guest",
        phone,
        pickupFromLabel(b),
        addr.line || "",
        addr.landmark || "",
        addr.pincode || "",
        b.destination || "",
        b.pickupConfirmed ? "Yes" : "No",
      ].map(formatCsvCell).join(",");
    });
    const csv = [header.map(formatCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `driver-pickup-list-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const state = AsyncState({ loading, error, onRetry: reload, className: "no-bookings" });

  return (
    <div className="admin-bookings-page">
      <div className="admin-bookings-header">
        <div>
          <h1>Bookings</h1>
          <p>Manage all customer bookings and upcoming door pickups</p>
        </div>
        <div className="booking-total">
          {tab === "all" ? `${filteredBookings.length} Bookings` : `${pickupBookings.length} Pickups`}
        </div>
      </div>

      <div className="bookings-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className={tab === "all" ? "active" : ""}
          onClick={() => setTab("all")}
        >
          All bookings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "pickup"}
          className={tab === "pickup" ? "active" : ""}
          onClick={() => setTab("pickup")}
        >
          Pickup planner
        </button>
      </div>

      {actionError && <p className="bookings-error" role="alert">{actionError}</p>}

      {tab === "all" ? (
        <>
          <div className="bookings-status-tabs" role="tablist" aria-label="Filter bookings by status">
            {STATUS_TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={statusTab === item.key}
                className={statusTab === item.key ? "bookings-status-tab active" : "bookings-status-tab"}
                onClick={() => chooseStatus(item.key)}
              >
                <span>{item.label}</span>
                <span className="bookings-status-tab-count">{bookings.filter(item.match).length}</span>
              </button>
            ))}
          </div>

          <div className="bookings-toolbar">
            <input
              type="text"
              placeholder="Search customer, trip or booking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <SearchSelect
              value={cityFilter}
              onChange={setCityFilter}
              options={[
                { value: "All", label: "All Pickup Cities" },
                { value: "__own__", label: "Own travel" },
                ...pickupCities.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <SearchSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={["All", "Active", "Inactive"].map((status) => ({
                value: status,
                label: status === "All" ? "All Status" : status,
              }))}
            />
          </div>

          <div className="bookings-table">
            <div className="bookings-row bookings-head">
              <span>Booking</span>
              <span>Customer</span>
              <span>Destination</span>
              <span>Travel date</span>
              <span>Total (quoted)</span>
              <span>Paid</span>
              <span>Booking status</span>
              <span>Payment</span>
              <span>View</span>
            </div>

            {state || (filteredBookings.length > 0 ? (
              filteredBookings.map((booking) => {
                const isActive = booking.isActive ?? booking.status !== "Cancelled";
                return (
                  <Fragment key={booking.id}>
                  <div className={openId === booking.id ? "bookings-row is-open" : "bookings-row"}>
                    <strong className="bookings-id">{booking.id}</strong>
                    <span className="bookings-cell bookings-customer" title={booking.customerEmail || booking.id}>
                      {booking.customerName || "Guest"}
                    </span>
                    <span className="bookings-cell">{booking.destination || "—"}</span>
                    <span className="bookings-cell">{formatDate(booking.date)}</span>
                    <span className="bookings-money">{formatMoney(booking.totalBudget ?? booking.amount)}</span>
                    <span className="bookings-money">{formatMoney(booking.amountPaid ?? 0)}</span>
                    <span className="bookings-status-cell">
                      <span className={`bookings-badge bookings-badge-${bookingTone(booking.status)}`}>{booking.status || "Unknown"}</span>
                      <select
                        className="bookings-active-select"
                        value={isActive ? "Active" : "Inactive"}
                        aria-label={`Activity for ${booking.customerName || "Guest"}`}
                        onChange={(e) => updateActive(booking.id, e.target.value === "Active")}
                      >
                        <option>Active</option>
                        <option>Inactive</option>
                      </select>
                    </span>
                    <span className="bookings-status-cell">
                      <span className={`bookings-badge bookings-badge-${paymentTone(booking.paymentStatus)}`}>{booking.paymentStatus || "Unpaid"}</span>
                    </span>
                    <span className="bookings-row-actions">
                      <button
                        type="button"
                        className="bookings-view-btn"
                        aria-expanded={openId === booking.id}
                        onClick={() => { setOpenId(openId === booking.id ? "" : booking.id); setChatFocusId(""); }}
                      >
                        View
                      </button>
                      <select
                        className="bookings-actions-select"
                        value=""
                        aria-label={`All actions for ${booking.customerName || "Guest"}`}
                        onChange={(e) => handleAction(booking, e.target.value)}
                      >
                        <option value="" disabled>All actions</option>
                        <option value="details">Details</option>
                        <option value="chat">Chat{unread[booking.id] > 0 ? ` (${unread[booking.id]} new)` : ""}</option>
                        <option value="delete">Delete</option>
                      </select>
                    </span>
                  </div>
                  {openId === booking.id && (
                    <BookingDetails
                      booking={booking}
                      onRead={refreshUnread}
                      onChanged={reload}
                      focusChat={chatFocusId === booking.id}
                    />
                  )}
                  </Fragment>
                );
              })
            ) : (
              <div className="no-bookings">{emptyMessage}</div>
            ))}
          </div>
        </>
      ) : (
        <div className="pp-wrap">
          <div className="bookings-toolbar pp-toolbar">
            <label className="pp-filter-field">
              <small>From date</small>
              <input type="date" value={ppFromDate} onChange={(e) => setPpFromDate(e.target.value)} />
            </label>
            <label className="pp-filter-field">
              <small>To date</small>
              <input type="date" value={ppToDate} onChange={(e) => setPpToDate(e.target.value)} />
            </label>
            <select aria-label="Pickup city" value={ppCity} onChange={(e) => setPpCity(e.target.value)}>
              <option value="All">All pickup cities</option>
              {pickupCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select aria-label="Destination" value={ppDest} onChange={(e) => setPpDest(e.target.value)}>
              <option value="All">All destinations</option>
              {ppDestinations.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select aria-label="Confirmation status" value={ppConfirmFilter} onChange={(e) => setPpConfirmFilter(e.target.value)}>
              <option value="All">All statuses</option>
              <option value="Unconfirmed">Unconfirmed</option>
              <option value="Confirmed">Confirmed</option>
            </select>
            <label className="pp-missing-toggle">
              <input type="checkbox" checked={ppMissingFirst} onChange={(e) => setPpMissingFirst(e.target.checked)} />
              <span>Missing details first</span>
            </label>
            <button type="button" className="pp-export-btn" onClick={exportDriverCsv} disabled={!pickupBookings.length}>
              Export driver list (CSV)
            </button>
          </div>

          <div className="bookings-table">
            <div className="pp-row pp-head">
              <span>Date</span>
              <span>Traveller &amp; Phone</span>
              <span>From</span>
              <span>Address, Landmark &amp; PIN</span>
              <span>Confirmed</span>
              <span>Actions</span>
            </div>
            {state || (pickupBookings.length > 0 ? (
              pickupBookings.map((b) => {
                const addr = b.pickupAddress || b.pickup?.address || {};
                const phone = b.pickupContactPhone || b.pickup?.contactPhone || b.contact?.phone || "";
                const missingDetails = !String(addr.line || "").trim() || !String(phone).trim();
                const tripMs = b.date ? new Date(`${b.date}T00:00:00`).getTime() : NaN;
                const within24h = Number.isFinite(tripMs) && tripMs - nowMs <= 24 * 60 * 60 * 1000 && tripMs >= nowMs - 24 * 60 * 60 * 1000;
                const isEditing = ppEditId === b.id;

                return (
                  <Fragment key={b.id}>
                    <div className={`pp-row${within24h && missingDetails ? " is-urgent" : ""}`}>
                      <span>
                        <strong>{formatDate(b.date)}</strong>
                        <small>{b.destination}</small>
                        {within24h && <em className="pp-urgent-badge">Within 24h</em>}
                      </span>
                      <span>
                        <strong>{b.customerName || b.contact?.name || "Guest"}</strong>
                        <small>{phone || "No phone"}</small>
                      </span>
                      <span>{pickupFromLabel(b)}</span>
                      <span>
                        {missingDetails ? (
                          <em className="pp-missing-badge">Missing address or phone</em>
                        ) : (
                          <>
                            <strong>{addr.line}</strong>
                            <small>{[addr.landmark, addr.pincode ? `PIN ${addr.pincode}` : ""].filter(Boolean).join(" · ")}</small>
                          </>
                        )}
                      </span>
                      <span>
                        <button
                          type="button"
                          className={`pp-confirm-btn ${b.pickupConfirmed ? "is-confirmed" : ""}`}
                          onClick={() => togglePickupConfirmed(b)}
                        >
                          {b.pickupConfirmed ? "Confirmed" : "Mark confirmed"}
                        </button>
                      </span>
                      <span>
                        <button type="button" className="pp-edit-btn" onClick={() => (isEditing ? setPpEditId("") : openPpEdit(b))}>
                          {isEditing ? "Close" : "Edit"}
                        </button>
                      </span>
                    </div>
                    {isEditing && (
                      <div className="pp-edit-panel">
                        <input
                          type="text"
                          value={ppLine}
                          maxLength={200}
                          placeholder="Address line (10–200 chars)"
                          onChange={(e) => setPpLine(e.target.value)}
                        />
                        <input
                          type="text"
                          value={ppLandmark}
                          maxLength={100}
                          placeholder="Landmark (optional)"
                          onChange={(e) => setPpLandmark(e.target.value)}
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={ppPincode}
                          placeholder="6-digit PIN"
                          onChange={(e) => setPpPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        />
                        <input
                          type="tel"
                          maxLength={20}
                          value={ppPhone}
                          placeholder="Contact phone"
                          onChange={(e) => setPpPhone(e.target.value)}
                        />
                        <button type="button" className="pp-save-btn" onClick={() => savePpEdit(b.id)}>Save</button>
                      </div>
                    )}
                  </Fragment>
                );
              })
            ) : (
              <div className="no-bookings">No upcoming door-pickup bookings match these filters.</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
