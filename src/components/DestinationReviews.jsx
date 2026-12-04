// DestinationReviews: Application module for components/DestinationReviews.jsx.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiLock, FiStar } from "react-icons/fi";
import { authService } from "../services/authService";
import { reviewsService } from "../services/reviewService";
import { formatDate } from "../services/format";
import "./DestinationReviews.css";

const ratingLabels = ["Poor", "Fair", "Good", "Very good", "Excellent"];
const confirmation = "Thank you! Your review will appear after it is approved.";

function Stars({ rating }) {
  return (
    <span className="rv-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <FiStar key={star} className={star <= rating ? "rv-star-filled" : "rv-star-empty"} aria-hidden="true" />
      ))}
    </span>
  );
}

function Avatar({ name }) {
  return <span className="rv-avatar" aria-hidden="true">{String(name || "?").trim().charAt(0).toUpperCase() || "?"}</span>;
}

export default function DestinationReviews({ destinationId }) {
  const location = useLocation();
  const [reviews, setReviews] = useState([]);
  const [loadedDestinationId, setLoadedDestinationId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [customer, setCustomer] = useState(null);
  const [checking, setChecking] = useState(true);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    authService.getSession()
      .then((session) => active && setCustomer(session))
      .catch((error) => {
        console.warn("Could not check review login:", error);
        if (active) setCustomer(null);
      })
      .finally(() => active && setChecking(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    reviewsService.listApproved(destinationId)
      .then((rows) => {
        if (!active) return;
        setReviews(rows);
        setLoadError("");
        setLoadedDestinationId(destinationId);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error.message);
        setLoadedDestinationId(destinationId);
      });
    return () => { active = false; };
  }, [destinationId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!reviewText.trim()) return;

    setSending(true);
    setFormError("");
    setSent(false);
    try {
      await reviewsService.submit({ destinationId, rating, review: reviewText.trim() });
      setRating(5);
      setHoverRating(0);
      setReviewText("");
      setSent(true);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSending(false);
    }
  };

  const total = reviews.length;
  const loading = loadedDestinationId !== destinationId;
  const average = total
    ? reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / total
    : 0;
  const counts = [5, 4, 3, 2, 1].map((stars) =>
    reviews.filter((item) => Number(item.rating) === stars).length
  );
  const displayRating = hoverRating || rating;

  return (
    <section className="rv-reviews" aria-labelledby="rv-heading">
      <header className="rv-heading">
        <span className="rv-eyebrow">REVIEWS</span>
        <h2 id="rv-heading">Traveller reviews</h2>
      </header>

      <div className="rv-top-grid">
        <section className="rv-summary" aria-label="Review summary">
          {loading ? (
            <div className="rv-summary-skeleton" role="status">Loading reviews...</div>
          ) : loadError ? (
            <p className="rv-error" role="alert">{loadError}</p>
          ) : total ? (
            <>
              <div className="rv-average">
                <strong>{average.toFixed(1)}</strong>
                <div>
                  <Stars rating={Math.round(average)} />
                  <span className="rv-based-on">Based on {total} {total === 1 ? "review" : "reviews"}</span>
                </div>
              </div>
              <div className="rv-distribution">
                {counts.map((count, index) => {
                  const stars = 5 - index;
                  return (
                    <div className="rv-distribution-row" key={stars}>
                      <span>{stars} star{stars === 1 ? "" : "s"}</span>
                      <span className="rv-bar" role="meter" aria-label={`${stars} star reviews`} aria-valuemin="0" aria-valuemax={total} aria-valuenow={count}>
                        <span style={{ width: `${(count / total) * 100}%` }} />
                      </span>
                      <span className="rv-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rv-empty">
              <FiStar aria-hidden="true" />
              <p>No reviews yet. Be the first to share your trip.</p>
            </div>
          )}
        </section>

        {checking ? (
          <div className="rv-write-card rv-write-skeleton" role="status">Checking your account...</div>
        ) : !customer ? (
          <section className="rv-locked-card" aria-label="Sign in to write a review">
            <span className="rv-lock-badge"><FiLock aria-hidden="true" /></span>
            <h3>Log in to share your experience</h3>
            <p>Only travellers with an account can write reviews</p>
            <div className="rv-auth-actions">
              <Link className="rv-button" to="/login" state={{ from: location.pathname }}>Log in</Link>
              <Link className="rv-button rv-button-outline" to="/signup" state={{ from: location.pathname }}>Create account</Link>
            </div>
          </section>
        ) : (
          <form className="rv-write-card" onSubmit={submit}>
            <h3>Write a review</h3>
            <div className="rv-reviewing-as">
              <Avatar name={customer.name} />
              <span>Reviewing as <strong>{customer.name}</strong></span>
            </div>
            <fieldset className="rv-rating-picker">
              <legend>Your rating</legend>
              <div className="rv-rating-controls" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const selected = star <= displayRating;
                  return (
                    <button
                      type="button"
                      className={selected ? "rv-rating-star rv-star-filled" : "rv-rating-star rv-star-empty"}
                      key={star}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={rating === star}
                      onMouseEnter={() => setHoverRating(star)}
                      onFocus={() => setHoverRating(star)}
                      onBlur={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                    >
                      <FiStar aria-hidden="true" />
                    </button>
                  );
                })}
                <span className="rv-rating-label">{ratingLabels[displayRating - 1]}</span>
              </div>
            </fieldset>
            <label className="rv-text-label" htmlFor="rv-review-text">Your review</label>
            <textarea
              id="rv-review-text"
              maxLength={1500}
              rows={4}
              placeholder="Tell other travellers about your trip"
              value={reviewText}
              onChange={(event) => {
                setReviewText(event.target.value);
                setFormError("");
                setSent(false);
              }}
            />
            <div className="rv-form-footer">
              <span className="rv-counter">{reviewText.length} / 1500</span>
              <button className="rv-button rv-submit-button" type="submit" disabled={sending || !reviewText.trim()}>
                {sending ? "Sending..." : "Submit review"}
              </button>
            </div>
            {sent && <p className="rv-success" role="status">{confirmation}</p>}
            {formError && <p className="rv-error" role="alert">{formError}</p>}
          </form>
        )}
      </div>

      {!loading && total > 0 && !loadError && (
        <div className="rv-review-grid">
          {reviews.map((item) => (
            <article className="rv-review-card" key={item.id}>
              <div className="rv-review-card-top">
                <div className="rv-review-author">
                  <Avatar name={item.customer} />
                  <div>
                    <strong>{item.customer}</strong>
                    <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                  </div>
                </div>
                <Stars rating={Number(item.rating)} />
              </div>
              <p className="rv-review-copy">{item.review}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
