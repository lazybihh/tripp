// AccountOverview: /account. Counts, bookings waiting for payment, the next trip and the latest messages.
import { Link } from "react-router-dom";
import { FiArrowRight, FiCalendar, FiCreditCard, FiHeart, FiMap, FiNavigation, FiAlertCircle } from "react-icons/fi";
import { accountService } from "../../services/accountService";
import { formatRupees } from "../../services/bookingStatus";
import { formatTripDate } from "../../services/format";
import { useApiData } from "../../hooks/useApiData";
import { useAction } from "../../hooks/useAsync";
import "./AccountOverview.css";

export default function AccountOverview() {
  const { data, loading, error, reload } = useApiData(() => accountService.summary(), []);
  const { error: actionError, run } = useAction();

  if (loading && !data) return <p className="account-empty" role="status">Loading your account...</p>;
  if (error) return <p className="account-message error" role="alert">{error} <button type="button" onClick={reload}>Try again</button></p>;
  const summary = data;

  const stats = [
    { icon: FiMap, value: summary.activeBookings, label: "Active bookings", to: "/account/bookings" },
    { icon: FiCalendar, value: summary.totalBookings, label: "Total bookings", to: "/account/bookings" },
    { icon: FiCreditCard, value: formatRupees(summary.balanceDue), label: "Balance due on confirmed trips", to: "/account/payments" },
    { icon: FiHeart, value: summary.wishlistCount, label: "Saved destinations", to: "/account/wishlist" },
  ];

  const awaiting = summary.awaitingPayment || [];
  const hasTrips = awaiting.length > 0 || summary.nextTrip;

  return (
    <>
      <ul className="ov-stats">
        {stats.map(({ icon: Icon, value, label, to }) => (
          <li key={label}>
            <Link to={to} className="ov-stat">
              <span className="ov-stat-icon" aria-hidden="true"><Icon /></span>
              <strong>{value}</strong>
              <small>{label}</small>
            </Link>
          </li>
        ))}
      </ul>

      <div className="ov-grid">
        <div className="ov-main">
          {awaiting.length > 0 && (
            <section className="account-card ov-alert" aria-labelledby="ov-pay-title">
              <div className="ov-alert-head">
                <FiAlertCircle aria-hidden="true" />
                <div>
                  <span>ACTION NEEDED</span>
                  <h2 id="ov-pay-title">Waiting for your payment</h2>
                </div>
              </div>
              {awaiting.map((booking) => (
                <div className="account-row" key={booking.id}>
                  <span>
                    <strong>{booking.destination}</strong>
                    <br />
                    <small>Booking {booking.id} · advance {formatRupees(booking.advanceAmount)}</small>
                  </span>
                  <Link className="account-linkbtn" to={`/account/bookings/${booking.id}`}>Pay advance</Link>
                </div>
              ))}
              <p className="account-note">These trips are saved but not booked yet. Nothing is reserved until the advance is paid and our team approves it.</p>
            </section>
          )}

          {summary.nextTrip && (
            <section className="account-card ov-next" aria-labelledby="ov-next-title">
              <span className="ov-eyebrow">COMING UP</span>
              <h2 id="ov-next-title">{summary.nextTrip.destination}</h2>
              <p>{formatTripDate(summary.nextTrip.date)} · {summary.nextTrip.days || 1} day(s)</p>
              <Link className="account-linkbtn" to={`/account/bookings/${summary.nextTrip.id}`}>
                View booking <FiArrowRight aria-hidden="true" />
              </Link>
            </section>
          )}

          {!hasTrips && (
            <section className="account-card ov-empty">
              <span className="ov-empty-icon" aria-hidden="true"><FiNavigation /></span>
              <h2>No upcoming trips yet</h2>
              <p>Tell us where you want to go and we will build a plan you can book.</p>
              <Link className="account-linkbtn" to="/create-trip">
                Plan a trip <FiArrowRight aria-hidden="true" />
              </Link>
            </section>
          )}
        </div>

        <section className="account-card ov-updates" aria-labelledby="ov-updates-title">
          <div className="account-section-heading">
            <div>
              <span>MESSAGES</span>
              <h2 id="ov-updates-title">Latest updates</h2>
            </div>
            {summary.unreadNotifications > 0 && (
              <button
                type="button"
                className="account-btn secondary ov-markread"
                onClick={() => run(async () => { await accountService.markNotificationsRead(); await reload(); })}
              >
                Mark all read
              </button>
            )}
          </div>
          {summary.unreadNotifications > 0 && (
            <p className="ov-new-count">{summary.unreadNotifications} new</p>
          )}
          {actionError && <p className="account-message error" role="alert">{actionError}</p>}
          {summary.notifications?.length ? summary.notifications.map((note) => (
            <div className={`account-row${note.read ? "" : " unread"}`} key={note.id}>
              <span>
                <strong>{note.title}</strong>
                <br />
                <small>{note.body}</small>
              </span>
              {note.bookingId && <Link className="account-linkbtn secondary" to={`/account/bookings/${note.bookingId}`}>View booking</Link>}
            </div>
          )) : <p className="account-empty">No updates yet. We message you here when something changes on a booking.</p>}
        </section>
      </div>
    </>
  );
}
