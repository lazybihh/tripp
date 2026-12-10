// AdminBookings: Application module for pages/admin/AdminBookings.jsx.
import { Fragment, useMemo, useState } from "react";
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
const notificationLabel = (status) => {
  const key = String(status || "").toLowerCase();
  if (key === "sent") return "Sent";
  if (key === "failed") return "Failed";
  if (key === "skipped") return "Skipped";
  if (key === "pending") return "Pending";
  return status || "Unknown";
};
// failed / skipped must never read like a delivered message
const deliveryTone = (label) => {
  if (label === "Sent") return "bookings-badge-success";
  if (label === "Failed") return "bookings-badge-danger";
  if (label === "Pending") return "bookings-badge-warning";
  return "bookings-badge-neutral";
};
const smsLabel = (row) => {
  if (row.smsSent) return "Sent";
  const key = String(row.smsStatus || "").toLowerCase();
  if (key === "sent") return "Sent";
  if (key === "failed") return "Failed";
  if (key === "skipped") return "Skipped";
  if (key === "pending") return "Pending";
  return "Not sent";
};

function NotificationStatus({ bookingId, refreshKey }) {
  const { data, loading, error, reload } = useApiData(() => adminNotificationService.list(bookingId), [bookingId, refreshKey]);
  const rows = Array.isArray(data) ? data : [];
  return (
    <section className="bookings-panel bookings-notification-status">
      <h3>Customer notifications</h3>
      {loading && <p role="status">Loading...</p>}
      {error && <p className="bookings-error" role="alert">{error} <button type="button" className="bookings-btn plain" onClick={reload}>Try again</button></p>}
      {!loading && !error && rows.length === 0 && <p className="bookings-hint">No notifications were sent for this booking yet.</p>}
      {rows.length > 0 && (
        <div className="bd-table-scroll">
          <table className="bookings-mini-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Email</th>
                <th>SMS</th>
                <th>Error details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const email = notificationLabel(row.emailStatus);
                const sms = smsLabel(row);
                return (
                  <tr key={row.id}>
                    <td className="bd-nowrap">{dateTime(row.createdAt)}</td>
                    <td>{row.title || "—"}</td>
                    <td><span className={`bookings-badge ${deliveryTone(email)}`}>{email}</span></td>
                    <td><span className={`bookings-badge ${deliveryTone(sms)}`}>{sms}</span></td>
                    <td>
                      {row.emailError ? <div className="bookings-error">Email: {row.emailError}</div> : null}
                      {row.smsError ? <div className="bookings-error">SMS: {row.smsError}</div> : null}
                      {!row.emailError && !row.smsError ? <span className="bd-muted">—</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="bookings-hint">
        Customers always see these messages in their dashboard. "skipped" means nothing was sent (for example no email provider is set up);
        "failed" means the provider rejected it and the error is shown here.
      </p>
    </section>
  );
}

// The refund wording is deliberately narrow: "approved" and "processing" are never shown as completed.
const refundSummary = (refund) => {
  if (!refund) return null;
  const status = String(refund.status || "").toLowerCase();
  if (status === "done" || status === "refunded") {
    return { label: "Refunded", tone: "success", variant: "done", note: "Confirmed by the payment gateway." };
  }
  if (status === "processing") {
    return { label: "In progress at gateway", tone: "info", variant: "processing", note: "Sent to the payment gateway; waiting for its confirmation." };
  }
  if (status === "failed") {
    return { label: "Needs attention", tone: "danger", variant: "failed", note: "The payment gateway reported a failure. Send the refund again from the booking decision." };
  }
  return { label: "Refund pending", tone: "warning", variant: "pending", note: "Approved and waiting to be sent to the payment gateway." };
};

const statusHistoryItems = (history) =>
  (Array.isArray(history) ? history : [])
    .map((entry, index) => {
      if (typeof entry === "string") return { key: `entry-${index}`, label: entry, at: "", note: "" };
      return {
        key: entry.id || `entry-${index}`,
        label: entry.status || entry.title || entry.label || "Status updated",
        at: entry.at || entry.createdAt || entry.date || "",
        note: entry.note || entry.reason || "",
      };
    })
    .sort((a, b) => {
      const at = new Date(a.at).getTime();
      const bt = new Date(b.at).getTime();
      if (Number.isNaN(at) || Number.isNaN(bt)) return 0;
      return at - bt;
    });

function BookingDetails({ booking, onRead, focusChat, onChanged, deleteConfirm, onConfirmDelete, onCancelDelete }) {
  const contact = booking.contact || {};
  const travellers = Array.isArray(booking.travellerDetails) ? booking.travellerDetails : [];
  const adults = Number(booking.adults ?? booking.travellers ?? 0);
  const kids = Number(booking.kids) || 0;
  const kidAges = Array.isArray(booking.kidAges) ? booking.kidAges : [];
  const hotel = booking.hotel && typeof booking.hotel === "object" ? booking.hotel : null;
  const itinerary = Array.isArray(booking.itinerary) ? booking.itinerary : [];
  const method = typeof booking.paymentMethod === "object" ? JSON.stringify(booking.paymentMethod) : booking.paymentMethod;
  const [notesKey, setNotesKey] = useState(0);
  const isActive = booking.isActive ?? booking.status !== "Cancelled";
  const [selectedTab, setSelectedTab] = useState(focusChat ? "chat" : "overview");

  const totalBudget = booking.totalBudget ?? booking.amount ?? 0;
  const amountPaid = Number(booking.amountPaid) || 0;
  const balanceDue = booking.balanceDue !== undefined && booking.balanceDue !== null
    ? Number(booking.balanceDue) || 0
    : Math.max(Number(totalBudget || 0) - amountPaid, 0);
  const advancePaid = booking.advanceAmount !== undefined && booking.advanceAmount !== null
    ? Number(booking.advanceAmount) || 0
    : booking.paymentStatus === "Advance paid" ? amountPaid : 0;
  const refund = booking.refund || null;
  const refundInfo = refundSummary(refund);
  const addr = booking.pickupAddress || booking.pickup?.address || {};
  const pickupPhone = booking.pickupContactPhone || booking.pickup?.contactPhone || "";
  const history = statusHistoryItems(booking.statusHistory);

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "customers", label: "Customer & travellers" },
    { key: "payment", label: "Payment & refund" },
    { key: "transport", label: "Transport & pickup" },
    { key: "itinerary", label: "Itinerary" },
    { key: "chat", label: "Chat" },
    { key: "notifications", label: "Notifications & history" },
  ];

  const overviewContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-overview" aria-labelledby="bd-tab-overview">
      <section className="bd-decision-section">
        <h3 className="bd-section-title">Actions</h3>
        <BookingDecisionPanel booking={booking} onChanged={async () => { await onChanged?.(); setNotesKey((k) => k + 1); }} />
      </section>

      <div className="bd-grid">
        <section>
          <h3>Booking</h3>
          <Field label="Booking ID" value={booking.id} />
          <Field label="Status" value={booking.status} />
          <Field label="Activity" value={isActive ? "Active" : "Inactive"} />
          <Field label="Booked at" value={dateTime(booking.bookedAt || booking.createdAt)} />
          <Field label="Payment status" value={booking.paymentStatus || "Unpaid"} />
          <Field label="Total (quoted)" value={formatMoney(totalBudget)} />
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
          {booking.timeOfDay && <Field label="Arrival" value={booking.timeOfDay} />}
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
      </div>
    </div>
  );

  const customersContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-customers" aria-labelledby="bd-tab-customers">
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
      </div>

      <h3 className="bd-section-title">Travellers ({travellers.length || booking.travellers || 0})</h3>
      {travellers.length ? (
        <div className="bd-table-scroll">
          <table className="bd-table">
            <thead>
              <tr><th>#</th><th>Name</th><th>Age</th><th>Gender</th></tr>
            </thead>
            <tbody>
              {travellers.map((person, index) => (
                <tr key={index}><td>{index + 1}</td><td>{person.name}</td><td>{person.age}</td><td>{person.gender || "—"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="bd-empty">No traveller details were saved with this booking.</p>}

      <h3 className="bd-section-title">Special requests</h3>
      <p className="bd-text">{booking.specialRequests || "None"}</p>
    </div>
  );

  const paymentContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-payment" aria-labelledby="bd-tab-payment">
      <div className="bd-grid">
        <section>
          <h3>Payment</h3>
          <Field label="Total (quoted)" value={rupees(totalBudget)} />
          <Field label="Advance" value={advancePaid > 0 ? rupees(advancePaid) : "—"} />
          <Field label="Amount paid" value={rupees(amountPaid)} />
          <Field label="Balance due" value={rupees(balanceDue)} />
          <Field label="Payment status" value={booking.paymentStatus || "Unpaid"} />
          <Field label="Payment method" value={method} />
          <Field label="Transaction ID" value={booking.transactionId} />
        </section>
        <section>
          <h3>Refund</h3>
          {refund ? (
            <div className={`bd-refund-block is-${refundInfo.variant}`}>
              <div className="bd-refund-head">
                <strong className="bd-refund-amount">{rupees(refund.amount)}</strong>
                <span className={`bookings-badge bookings-badge-${refundInfo.tone}`}>{refundInfo.label}</span>
              </div>
              <p className="bd-refund-note">{refundInfo.note}</p>
              <Field label="Stored refund status" value={refund.status || "pending"} />
              <Field label="Reason" value={refund.reason} />
              <Field label="Approved" value={refund.approvedAt ? dateTime(refund.approvedAt) : ""} />
              <Field label="Refunded" value={refund.refundedAt ? dateTime(refund.refundedAt) : ""} />
            </div>
          ) : (
            <p className="bd-empty">No refund recorded for this booking.</p>
          )}
        </section>
      </div>
    </div>
  );

  const transportContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-transport" aria-labelledby="bd-tab-transport">
      <div className="bd-grid">
        <section>
          <h3>Pickup</h3>
          <Field label="Pickup city" value={pickupFromLabel(booking)} />
          <Field label="Own transport" value={booking.pickup ? (booking.pickup.ownTransport ? "Yes" : "No") : ""} />
          <Field label="Pickup address" value={addr.line} />
          <Field label="Landmark" value={addr.landmark} />
          <Field label="PIN code" value={addr.pincode} />
          <Field label="Contact phone" value={pickupPhone} />
          <Field label="Confirmation status" value={booking.pickupConfirmed ? "Confirmed" : "Unconfirmed"} />
          {hasDoorPickup(booking) && (
            <button
              type="button"
              className="bd-copy-pickup"
              onClick={() => {
                const text = [
                  booking.customerName || booking.contact?.name || "Traveller",
                  pickupPhone,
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
          )}
          <p className="bookings-hint">Pickup details are edited and confirmed in the Pickup planner tab.</p>
        </section>
        <section>
          <h3>Transport</h3>
          <Field label="Mode" value={booking.transport} />
          <Field label="Service" value={booking.transportName} />
          <Field label="Ticket class" value={booking.transportClass} />
          <Field label="Report at (going)" value={booking.outbound?.reportPoint} />
          <Field label="Report at (return)" value={booking.return?.reportPoint} />
          <Field label="Ticket price" value={booking.transportPrice ? rupees(booking.transportPrice) : ""} />
        </section>
      </div>
    </div>
  );

  const itineraryContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-itinerary" aria-labelledby="bd-tab-itinerary">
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
          <h3 className="bd-section-title">Not scheduled</h3>
          <p className="bd-text">{booking.unscheduled.map((place) => `${place.name} (${place.interest})`).join(", ")}</p>
        </>
      )}
    </div>
  );

  const chatContent = (
    <div className="bd-tab-panel booking-detail-chat" role="tabpanel" id="bd-panel-chat" aria-labelledby="bd-tab-chat">
      <h3 className="bd-section-title">Chat with customer</h3>
      {booking.customerId
        ? <BookingChat bookingId={booking.id} role="admin" onRead={onRead} />
        : <p className="bd-empty">This booking was made by a guest, so chat is not available.</p>}
    </div>
  );

  const notificationsContent = (
    <div className="bd-tab-panel" role="tabpanel" id="bd-panel-notifications" aria-labelledby="bd-tab-notifications">
      <NotificationStatus bookingId={booking.id} refreshKey={notesKey} />

      <section className="bd-history">
        <h3 className="bd-section-title">Status history</h3>
        {history.length ? (
          <ol className="bd-status-history">
            {history.map((item) => (
              <li key={item.key}>
                <span className="bd-history-dot" aria-hidden="true" />
                <div className="bd-history-body">
                  <strong>{item.label}</strong>
                  {item.at ? <small>{dateTime(item.at)}</small> : null}
                  {item.note ? <p>{item.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="bd-empty">No status changes recorded yet.</p>
        )}
      </section>
    </div>
  );

  return (
    <div className="booking-detail-panel">
      {deleteConfirm && (
        <div className="bd-delete-confirm" role="alertdialog" aria-label={`Delete booking ${booking.id}`}>
          <div>
            <strong>Delete booking {booking.id}?</strong>
            <p>This permanently removes the booking for {booking.customerName || "this customer"}. It cannot be undone.</p>
          </div>
          <div className="bd-delete-actions">
            <button type="button" className="bookings-btn plain" onClick={onCancelDelete}>Cancel</button>
            <button type="button" className="bookings-btn bad" onClick={onConfirmDelete}>Delete</button>
          </div>
        </div>
      )}

      <header className="bd-header">
        <div className="bd-header-top">
          <div className="bd-header-main">
            <p className="bd-header-eyebrow">Booking</p>
            <h2 className="bd-header-id">{booking.id}</h2>
            <p className="bd-header-customer">{booking.customerName || "Guest (no account)"}</p>
            <p className="bd-header-destination">{[booking.destination, booking.country].filter(Boolean).join(", ") || "—"}</p>
          </div>
          <div className="bd-header-badges">
            <span className={`bookings-badge bookings-badge-${bookingTone(booking.status)}`}>{booking.status || "Unknown"}</span>
            <span className={`bookings-badge bookings-badge-${paymentTone(booking.paymentStatus)}`}>{booking.paymentStatus || "Unpaid"}</span>
          </div>
        </div>

        <div className="bd-summary-strip">
          <div className="bd-summary-item">
            <small>Total (quoted)</small>
            <strong>{rupees(totalBudget)}</strong>
          </div>
          <div className="bd-summary-item">
            <small>Advance</small>
            <strong>{advancePaid > 0 ? rupees(advancePaid) : "—"}</strong>
          </div>
          <div className="bd-summary-item">
            <small>Paid</small>
            <strong>{rupees(amountPaid)}</strong>
          </div>
          <div className="bd-summary-item">
            <small>Balance due</small>
            <strong>{rupees(balanceDue)}</strong>
          </div>
          {refund && (
            <div className="bd-summary-item">
              <small>Refund</small>
              <strong>{rupees(refund.amount)} · {refundInfo.label}</strong>
            </div>
          )}
        </div>
      </header>

      <div className="bd-tab-bar" role="tablist" aria-label="Booking detail sections">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`bd-tab-${tab.key}`}
            aria-selected={selectedTab === tab.key}
            aria-controls={`bd-panel-${tab.key}`}
            className={selectedTab === tab.key ? "active" : ""}
            onClick={() => setSelectedTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bd-tab-content">
        {selectedTab === "overview" && overviewContent}
        {selectedTab === "customers" && customersContent}
        {selectedTab === "payment" && paymentContent}
        {selectedTab === "transport" && transportContent}
        {selectedTab === "itinerary" && itineraryContent}
        {selectedTab === "chat" && chatContent}
        {selectedTab === "notifications" && notificationsContent}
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
  const [pendingDeleteId, setPendingDeleteId] = useState("");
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

  // The confirmation is shown inside the detail panel: this opens it, and removes once Delete is pressed there.
  const deleteBooking = (id, confirmed = false) => {
    if (!confirmed) {
      setOpenId(id);
      setPendingDeleteId(id);
      return;
    }
    setPendingDeleteId("");
    run(() => bookingsService.remove(id));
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
                      deleteConfirm={pendingDeleteId === booking.id}
                      onConfirmDelete={() => deleteBooking(booking.id, true)}
                      onCancelDelete={() => setPendingDeleteId("")}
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
