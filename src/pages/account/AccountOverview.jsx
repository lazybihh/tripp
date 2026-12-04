// AccountOverview: /account. Counts, the next trip, bookings waiting for payment, balance due and the latest messages.
import { Link } from "react-router-dom";
import { accountService } from "../../services/accountService";
import { formatRupees } from "../../services/bookingStatus";
import { formatTripDate } from "../../services/format";
import { useApiData } from "../../hooks/useApiData";
import { useAction } from "../../hooks/useAsync";

export default function AccountOverview() {
  const { data, loading, error, reload } = useApiData(() => accountService.summary(), []);
  const { error: actionError, run } = useAction();

  if (loading && !data) return <p className="account-empty" role="status">Loading your account...</p>;
  if (error) return <p className="account-message error" role="alert">{error} <button type="button" onClick={reload}>Try again</button></p>;
  const summary = data;

  return (
    <>
      <section className="account-card">
        <div className="account-section-heading"><div><span>AT A GLANCE</span><h2>Your trips</h2></div><Link to="/account/bookings">All bookings</Link></div>
        <div className="account-stats">
          <div className="account-stat"><strong>{summary.activeBookings}</strong><span>Active bookings</span></div>
          <div className="account-stat"><strong>{summary.totalBookings}</strong><span>Total bookings</span></div>
          <div className="account-stat"><strong>{formatRupees(summary.balanceDue)}</strong><span>Balance due on confirmed trips</span></div>
          <div className="account-stat"><strong>{summary.wishlistCount}</strong><span>Saved destinations</span></div>
        </div>
      </section>

      {summary.awaitingPayment?.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>ACTION NEEDED</span><h2>Waiting for your payment</h2></div></div>
          {summary.awaitingPayment.map((booking) => (
            <div className="account-row" key={booking.id}>
              <span><strong>{booking.destination}</strong><br /><small>{booking.id} · advance {formatRupees(booking.advanceAmount)}</small></span>
              <Link className="account-linkbtn" to={`/account/bookings/${booking.id}`}>Pay advance</Link>
            </div>
          ))}
          <p className="account-note">These trips are saved but not booked yet. Nothing is reserved until the advance is paid and our team approves it.</p>
        </section>
      )}

      {summary.nextTrip && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>COMING UP</span><h2>Next confirmed trip</h2></div></div>
          <div className="account-row">
            <span><strong>{summary.nextTrip.destination}</strong><br /><small>{formatTripDate(summary.nextTrip.date)} · {summary.nextTrip.days || 1} day(s)</small></span>
            <Link className="account-linkbtn" to={`/account/bookings/${summary.nextTrip.id}`}>View booking</Link>
          </div>
        </section>
      )}

      <section className="account-card">
        <div className="account-section-heading">
          <div><span>MESSAGES</span><h2>Latest updates{summary.unreadNotifications > 0 ? ` (${summary.unreadNotifications} new)` : ""}</h2></div>
          {summary.unreadNotifications > 0 && (
            <button type="button" className="account-btn secondary" onClick={() => run(async () => { await accountService.markNotificationsRead(); await reload(); })}>Mark all read</button>
          )}
        </div>
        {actionError && <p className="account-message error" role="alert">{actionError}</p>}
        {summary.notifications?.length ? summary.notifications.map((note) => (
          <div className={`account-row${note.read ? "" : " unread"}`} key={note.id}>
            <span><strong>{note.title}</strong><br /><small>{note.body}</small></span>
            {note.bookingId && <Link to={`/account/bookings/${note.bookingId}`}>{note.bookingId}</Link>}
          </div>
        )) : <p className="account-empty">No updates yet. We message you here when something changes on a booking.</p>}
      </section>
    </>
  );
}
