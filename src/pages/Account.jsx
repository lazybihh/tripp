// Account: Application module for pages/Account.jsx.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BookingChat, { useUnreadChat } from "../components/BookingChat";
import { authService } from "../services/authService";
import { myBookingsService } from "../services/bookingService";
import { reviewsService } from "../services/reviewService";
import { useCollection } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import "./Account.css";

function memberDate(value) {
  if (!value) return "Member";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Member"
    : `Member since ${date.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`;
}

function formatTotal(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function Account() {
  const { customer, refresh, logout } = useAuth();
  const { items: bookings, loading: bookingsLoading, error: bookingsError } = useCollection(myBookingsService);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [name, setName] = useState(customer.name || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [chatOpen, setChatOpen] = useState("");
  const { counts: unread, refresh: refreshUnread } = useUnreadChat("customer");

  useEffect(() => {
    let active = true;
    reviewsService.listMine()
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch((error) => {
        if (active) setReviewsError(error.message || "Could not load your reviews.");
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      await authService.updateProfile({ name, phone });
      await refresh();
      setMessage({ type: "success", text: "Your profile has been saved." });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Could not save your profile." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Could not log out." });
    }
  };

  return (
    <main className="account-page">
      <header className="account-hero">
        <span>YOUR TRAVELER ACCOUNT</span>
        <h1>Hello, {customer.name.split(/\s+/)[0]}</h1>
        <p>{customer.email}</p>
        <small>{memberDate(customer.createdAt)}</small>
      </header>

      <div className="account-content">
        <section className="account-card">
          <div className="account-section-heading">
            <div>
              <span>YOUR DETAILS</span>
              <h2>Profile</h2>
            </div>
          </div>
          <form className="account-profile-form" onSubmit={saveProfile}>
            <label>
              Name
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
            </label>
            <label>
              Email
              <input type="email" value={customer.email || ""} readOnly />
            </label>
            <label>
              Phone
              <input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} />
            </label>
            <div className="account-form-footer">
              <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
              {message.text && <p className={`account-message ${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
            </div>
          </form>
        </section>

        <section className="account-card">
          <div className="account-section-heading">
            <div>
              <span>YOUR JOURNEYS</span>
              <h2>My trips</h2>
            </div>
            <Link to="/booking">View all</Link>
          </div>
          {bookingsLoading ? (
            <p className="account-empty" role="status">Loading your trips...</p>
          ) : bookingsError ? (
            <p className="account-message error" role="alert">{bookingsError}</p>
          ) : bookings.length === 0 ? (
            <p className="account-empty">Your bookings will appear here when you plan a trip.</p>
          ) : (
            <div className="account-list">
              {bookings.map((booking) => (
                <div className="account-trip" key={booking.id}>
                  <Link className="account-list-item" to="/booking">
                    <span>
                      <strong>{booking.destination || "Your trip"}</strong>
                      <small>
                        {booking.date || "Date not selected"}
                        {booking.pickup?.ownTransport ? " · Own travel" : (booking.pickupCity || booking.pickup?.cityName) ? ` · From ${booking.pickupCity || booking.pickup?.cityName}` : ""}
                      </small>
                    </span>
                    <span className="account-list-meta">
                      <small className={`account-status ${String(booking.status || "Confirmed").toLowerCase()}`}>{booking.status || "Confirmed"}</small>
                      <strong>{formatTotal(booking.totalBudget)}</strong>
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="account-chat-toggle"
                    onClick={() => setChatOpen(chatOpen === booking.id ? "" : booking.id)}
                  >
                    {chatOpen === booking.id ? "Hide booking chat" : "Booking chat"}
                    {unread[booking.id] > 0 && <span className="chat-badge">{unread[booking.id]}</span>}
                  </button>
                  {chatOpen === booking.id && (
                    <BookingChat bookingId={booking.id} role="customer" onRead={refreshUnread} />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="account-card">
          <div className="account-section-heading">
            <div>
              <span>YOUR NOTES</span>
              <h2>My reviews</h2>
            </div>
          </div>
          {reviewsLoading ? (
            <p className="account-empty" role="status">Loading your reviews...</p>
          ) : reviewsError ? (
            <p className="account-message error" role="alert">{reviewsError}</p>
          ) : reviews.length === 0 ? (
            <p className="account-empty">Reviews you submit will appear here.</p>
          ) : (
            <div className="account-list">
              {reviews.map((review) => (
                <article className="account-review-item" key={review.id}>
                  <div>
                    <strong>{review.review}</strong>
                    <small>{review.destinationId || "Travel review"} · {review.rating}/5</small>
                  </div>
                  <span className={`account-status ${String(review.status).toLowerCase()}`}>{review.status}</span>
                </article>
              ))}
            </div>
          )}
        </section>

        <button type="button" className="account-logout" onClick={handleLogout}>Log out</button>
      </div>
    </main>
  );
}
