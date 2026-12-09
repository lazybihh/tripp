// AccountProfile: /account/profile. Name and email are edited here. The mobile number changes only through an OTP.
// Email is for communication only and is never verified.
import { useEffect, useState } from "react";
import { FiShield } from "react-icons/fi";
import OtpVerify from "../../components/OtpVerify";
import { authService } from "../../services/authService";
import { reviewsService } from "../../services/reviewService";
import { useAuth } from "../../context/AuthContext";

export default function AccountProfile() {
  const { customer, refresh } = useAuth();
  const [name, setName] = useState(customer.name || "");
  const [email, setEmail] = useState(customer.email || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [changingPhone, setChangingPhone] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");

  useEffect(() => {
    let active = true;
    reviewsService.listMine()
      .then((items) => { if (active) setReviews(items); })
      .catch((error) => { if (active) setReviewsError(error.message || "Could not load your reviews."); })
      .finally(() => { if (active) setReviewsLoading(false); });
    return () => { active = false; };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      await authService.updateProfile({ name, email });
      await refresh();
      setMessage({ type: "success", text: "Your profile has been saved." });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Could not save your profile." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="account-card">
        <div className="account-section-heading"><div><span>YOUR DETAILS</span><h2>Profile</h2></div></div>
        <form className="account-profile-form" onSubmit={saveProfile}>
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required /></label>
          <label>Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />
            <small className="account-note">You can add or change this email at any time. We use it only to send booking updates. It is not verified and is not used to log in.</small>
          </label>
          <div className="account-form-footer">
            <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
            {message.text && <p className={`account-message ${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
          </div>
        </form>
      </section>

      <section className="account-card">
        <div className="account-section-heading"><div><span>LOG IN NUMBER</span><h2>Mobile number</h2></div></div>
        <div className="account-row">
          <span><strong>{customer.phone}</strong> {customer.phoneVerified && <span className="account-badge tone-good"><FiShield /> Verified</span>}</span>
          {!changingPhone && <button type="button" className="account-btn secondary" onClick={() => { setChangingPhone(true); setPhoneMessage(""); }}>Change number</button>}
        </div>
        {phoneMessage && <p className="account-message success" role="status">{phoneMessage}</p>}
        {changingPhone && (
          <div>
            <p className="account-note">Enter the new number. We text it a code, and the number changes only after you enter it. You will use the new number to log in.</p>
            <OtpVerify
              purpose="phone-change"
              verifyLabel="Verify and change number"
              onVerified={async (answer, e164) => {
                await refresh();
                setChangingPhone(false);
                setPhoneMessage(`Your number is now ${e164}.`);
              }}
            />
            <button type="button" className="account-btn secondary" style={{ marginTop: 10 }} onClick={() => setChangingPhone(false)}>Keep my current number</button>
          </div>
        )}
      </section>

      <section className="account-card">
        <div className="account-section-heading"><div><span>YOUR NOTES</span><h2>My reviews</h2></div></div>
        {reviewsLoading ? <p className="account-empty" role="status">Loading your reviews...</p>
          : reviewsError ? <p className="account-message error" role="alert">{reviewsError}</p>
          : reviews.length === 0 ? <p className="account-empty">Reviews you submit will appear here.</p>
          : (
            <div className="account-list">
              {reviews.map((review) => (
                <article className="account-review-item" key={review.id}>
                  <div><strong>{review.review}</strong><small>{review.destinationId || "Travel review"} · {review.rating}/5</small></div>
                  <span className={`account-status ${String(review.status).toLowerCase()}`}>{review.status}</span>
                </article>
              ))}
            </div>
          )}
      </section>
    </>
  );
}
