// BookingDetail: one booking with its REAL status, what happens next, timeline, payments and refund.
// Used at /account/bookings/:id (logged-in customer) and /booking-status/:id (guest who verified the mobile number).
// A booking is "Confirmed" only when our team approved it. A refund is "complete" only when the gateway confirmed it.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import BookingChat from "../../components/BookingChat";
import OtpVerify from "../../components/OtpVerify";
import PayBookingButton from "../../components/PayBooking";
import { accountService, bookingActions } from "../../services/accountService";
import { PROGRESS_STEPS, canCancel, formatRupees, statusInfo } from "../../services/bookingStatus";
import { describePartyText, formatTripDate } from "../../services/format";
import { useApiData } from "../../hooks/useApiData";
import BackButton from "../../components/BackButton";
import "./Account.css";
import "./AccountPages.css";

const stamp = (value) => (value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");
const BY = { customer: "You", admin: "Our team", system: "System" };

function RefundBox({ booking }) {
  const refund = booking.refund;
  if (!refund?.amount) return null;
  const amount = formatRupees(refund.amount);
  if (refund.status === "done" || booking.status === "Refunded") {
    return <div className="bd-refund done" role="status"><strong>{amount} refunded.</strong> The payment gateway confirmed it. It goes to your original payment method.</div>;
  }
  if (refund.status === "failed") {
    return <div className="bd-refund failed" role="status"><strong>Refund of {amount} needs attention.</strong> The payment gateway could not process it. Our team will retry it. You can also write to us from Support.</div>;
  }
  if (refund.status === "processing") {
    return <div className="bd-refund" role="status"><strong>Refund of {amount} sent to the payment gateway.</strong> It is not complete until the gateway confirms it. This usually takes 5 to 7 working days.</div>;
  }
  return <div className="bd-refund" role="status"><strong>Refund of {amount} is being arranged.</strong> We have not sent it yet. This page shows it as refunded only after the payment gateway confirms it.</div>;
}

function CancelPanel({ booking, onDone }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unpaid = booking.status === "Awaiting payment";

  const submit = async () => {
    if (!unpaid && !reason.trim()) { setError("Please tell us why you want to cancel."); return; }
    setBusy(true); setError("");
    try {
      onDone(await bookingActions.cancel(booking.id, reason.trim()));
      setOpen(false);
    } catch (cause) { setError(cause.message); } finally { setBusy(false); }
  };

  if (!open) return <button type="button" className="account-btn danger" onClick={() => setOpen(true)}>{unpaid ? "Cancel this booking" : "Request cancellation"}</button>;
  return (
    <div className="bd-cancel">
      <p className="account-note">
        {unpaid
          ? "Nothing has been charged. The booking will be cancelled right away."
          : "Your booking stays active until our team reviews the request. We will tell you about any refund."}
      </p>
      {!unpaid && <textarea rows={3} maxLength={500} value={reason} placeholder="Why do you want to cancel?" onChange={(e) => setReason(e.target.value)} />}
      {error && <p className="account-message error" role="alert">{error}</p>}
      <div>
        <button type="button" className="account-btn danger" onClick={submit} disabled={busy}>{busy ? "Sending..." : unpaid ? "Yes, cancel booking" : "Send cancellation request"}</button>{" "}
        <button type="button" className="account-btn secondary" onClick={() => setOpen(false)} disabled={busy}>Keep booking</button>
      </div>
    </div>
  );
}

export default function BookingDetail({ guest = false }) {
  const { id } = useParams();
  const { data: booking, loading, error, status, reload, setData } = useApiData(
    () => (guest ? bookingActions.getOwn(id) : bookingActions.getMine(id)), [id, guest]
  );
  // payments of this booking (needs a logged-in customer)
  const payments = useApiData(() => (guest ? Promise.resolve(null) : accountService.payments()), [id, guest]);

  if (loading && !booking) return <main className="account-page"><p className="account-empty" role="status">Loading your booking...</p></main>;

  if (error) {
    return (
      <main className="account-page">
        <div className="account-content">
          <section className="account-card">
            <h2>We could not open this booking</h2>
            <p className="account-message error" role="alert">{error}</p>
            {guest ? (
              <>
                <p className="account-note">If you booked as a guest, verify the mobile number you used. Or <Link to="/login">log in</Link> with it.</p>
                <OtpVerify purpose="guest" verifyLabel="Verify number" onVerified={() => reload()} />
              </>
            ) : (
              <p>{status === 404 ? <Link to="/account/bookings">Back to my bookings</Link> : <button type="button" onClick={reload}>Try again</button>}</p>
            )}
          </section>
        </div>
      </main>
    );
  }

  const info = statusInfo(booking);
  const ownPayments = (payments.data?.payments || []).filter((p) => p.bookingId === booking.id);
  const contact = booking.contact || {};
  const travellers = Array.isArray(booking.travellerDetails) ? booking.travellerDetails : [];
  const itinerary = Array.isArray(booking.itinerary) ? booking.itinerary : [];
  const history = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];
  const adults = Math.max(1, Number(booking.adults ?? booking.travellers) || 1);
  const party = describePartyText(adults, Math.max(0, Number(booking.kids) || 0), Array.isArray(booking.kidAges) ? booking.kidAges : []);
  const pickup = booking.pickup?.ownTransport ? "Own travel" : (booking.pickupCity || booking.pickup?.cityName ? `From ${booking.pickupCity || booking.pickup?.cityName}` : "");
  const back = guest ? "/" : "/account/bookings";
  const balanceDue = Number(booking.balanceDue) || 0;

  const wrap = (children) => (guest ? <main className="account-page"><div className="account-content">{children}</div></main> : children);

  return wrap(
    <>
      <div className="back-row"><BackButton to={back} tone="light" /></div>
      <section className="account-card">
        <div className="account-section-heading">
          <div><span>{booking.id}</span><h2>{booking.destination}</h2></div>
          <span className={`account-badge tone-${info.tone}`}>{booking.status}</span>
        </div>
        <p>{info.explain}</p>
        {info.step > 0 && (
          <ol className="bd-progress" aria-label="Booking progress">
            {PROGRESS_STEPS.map((label, index) => (
              <li key={label} className={index + 1 < info.step ? "done" : index + 1 === info.step ? "now" : ""}>{label}</li>
            ))}
          </ol>
        )}
        <ul className="bd-next">{info.next.map((line) => <li key={line}>{line}</li>)}</ul>

        <RefundBox booking={booking} />

        <div className="account-form-footer" style={{ marginTop: 14 }}>
          {info.action === "pay" && (
            <PayBookingButton bookingId={booking.id} type="advance" amount={booking.advanceAmount} label={`Pay advance ${formatRupees(booking.advanceAmount)}`}
              className="account-btn" onPaid={(updated) => setData(updated || booking)} onCheckStatus={reload} />
          )}
          {info.action === "pay-balance" && (
            <PayBookingButton bookingId={booking.id} type="balance" amount={balanceDue} label={`Pay balance ${formatRupees(balanceDue)}`}
              className="account-btn" onPaid={(updated) => setData(updated || booking)} onCheckStatus={reload} />
          )}
          {canCancel(booking) && <CancelPanel booking={booking} onDone={setData} />}
          <Link className="account-btn secondary" to={back}>{guest ? "Home" : "All bookings"}</Link>
          {!guest && <Link className="account-btn secondary" to={`/account/support?booking=${booking.id}`}>Ask about this booking</Link>}
        </div>
        {guest && <p className="account-note">You booked as a guest. <Link to="/login">Log in with this mobile number</Link> to see all your bookings.</p>}
      </section>

      <section className="account-card">
        <div className="account-section-heading"><div><span>YOUR TRIP</span><h2>Details</h2></div></div>
        <div className="bd-facts">
          <div><small>Travel date</small><strong>{formatTripDate(booking.date)}</strong></div>
          <div><small>Duration</small><strong>{booking.days || 1} {Number(booking.days || 1) === 1 ? "day" : "days"}</strong></div>
          <div><small>Travellers</small><strong>{party}</strong></div>
          {pickup && <div><small>Pickup</small><strong>{pickup}</strong></div>}
          {(booking.transportName || booking.transport) && <div><small>Transport</small><strong>{booking.pickup?.ownTransport ? "Own travel" : [booking.transportName || booking.transport, booking.transportClass].filter(Boolean).join(" · ")}</strong></div>}
          {booking.outbound?.reportPoint && <div><small>Report at (going)</small><strong>{booking.outbound.reportPoint}</strong></div>}
          {booking.return?.reportPoint && <div><small>Report at (return)</small><strong>{booking.return.reportPoint}</strong></div>}
          {booking.hotel?.name && <div><small>Stay</small><strong>{booking.hotel.name}</strong></div>}
          {Number(booking.rooms) > 0 && <div><small>Rooms</small><strong>{booking.rooms}</strong></div>}
          {Number(booking.extraBeds) > 0 && <div><small>Extra beds</small><strong>{booking.extraBeds}</strong></div>}
          {contact.name && <div><small>Main traveller</small><strong>{contact.name}</strong></div>}
          {booking.customerPhone && <div><small>Mobile</small><strong>{booking.customerPhone}</strong></div>}
        </div>
      </section>

      <section className="account-card">
        <div className="account-section-heading"><div><span>MONEY</span><h2>Payments</h2></div></div>
        <div className="bd-facts">
          <div><small>Trip total</small><strong>{formatRupees(booking.totalBudget)}</strong></div>
          <div><small>Advance</small><strong>{formatRupees(booking.advanceAmount)}</strong></div>
          <div><small>Paid so far</small><strong>{formatRupees(booking.amountPaid)}</strong></div>
          <div><small>Balance</small><strong>{formatRupees(balanceDue)}</strong></div>
          {booking.transactionId && <div><small>Last payment reference</small><strong>{booking.transactionId}</strong></div>}
        </div>
        {ownPayments.length > 0 && (
          <div className="account-table-wrap" style={{ marginTop: 12 }}>
            <table className="account-pay-table">
              <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>{ownPayments.map((p) => (
                <tr key={p.id}><td>{stamp(p.paidAt || p.refundedAt || p.createdAt)}</td><td>{p.type}</td><td>{formatRupees(p.amount)}</td><td>{p.status}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      {itinerary.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>PLAN</span><h2>Itinerary</h2></div></div>
          <div className="bd-days">
            {itinerary.map((day) => (
              <div key={day.day}>
                <strong>Day {day.day}: {day.title}</strong>
                <ul>{(day.schedule || []).map((item, index) => <li key={index}>{[item.time, item.title, item.text].filter(Boolean).join(" — ")}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {travellers.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>PEOPLE</span><h2>Travellers</h2></div></div>
          {travellers.map((person, index) => (
            <div className="account-row" key={index}><span>{index + 1}. <strong>{person.name}</strong></span><small>Age {person.age}{person.gender ? ` · ${person.gender}` : ""}</small></div>
          ))}
        </section>
      )}

      {history.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>HISTORY</span><h2>Status timeline</h2></div></div>
          <ul className="bd-timeline">
            {[...history].reverse().map((entry, index) => (
              <li key={index}>
                <strong>{entry.status}</strong>
                <small>{stamp(entry.at)} · {BY[entry.by] || entry.by}</small>
                {entry.note && <span>{entry.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!guest && booking.customerId && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>MESSAGES</span><h2>Chat with the trip team</h2></div></div>
          <BookingChat bookingId={booking.id} role="customer" />
        </section>
      )}
    </>
  );
}
