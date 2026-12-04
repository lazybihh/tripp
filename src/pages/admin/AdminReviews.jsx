// AdminReviews: moderation queue for customer reviews.
// Table + status tabs, full text in an expandable row, and an in-page delete confirmation.
// Everything still goes through reviewsService (list, create, update, remove).
import { useMemo, useState } from "react";
import { AsyncState, SearchSelect } from "../../components/SharedUi";
import { useDestinations } from "../../services/destinationService";
import { REVIEW_STATUSES, reviewsService } from "../../services/reviewService";
import { formatDate } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminReviews.css";

const emptyForm = { customer: "", destinationId: "", rating: 5, review: "" };
const PREVIEW_LENGTH = 110;

// same tone mapping as the dashboard and bookings lists
const statusTone = (status) => {
  if (status === "Approved") return "success";
  if (status === "Pending") return "warning";
  if (status === "Hidden") return "neutral";
  return "neutral";
};
const stars = (rating) => "★".repeat(Math.max(0, Math.min(5, Number(rating) || 0)));

export default function AdminReviews() {
  const { items: reviews, loading, error, reload } = useCollection(reviewsService);
  const { destinations, getById } = useDestinations();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [expandedId, setExpandedId] = useState("");
  const [confirmingId, setConfirmingId] = useState("");
  const { error: actionError, run } = useAction();
  const [formError, setFormError] = useState("");

  const updateStatus = (id, status) => run(() => reviewsService.update(id, { status }));

  const deleteReview = async (review) => {
    const removed = await run(() => reviewsService.remove(review.id));
    if (!removed) return;
    setConfirmingId("");
    setExpandedId((current) => (current === review.id ? "" : current));
  };

  const addReview = async (event) => {
    event.preventDefault();
    if (!form.customer.trim() || !form.review.trim()) return setFormError("Enter the reviewer name and the review text.");
    setFormError("");
    const saved = await run(() => reviewsService.create({
      customer: form.customer.trim(),
      destinationId: form.destinationId,
      rating: Number(form.rating),
      review: form.review.trim(),
      status: "Approved",
    }));
    if (saved) {
      setForm(emptyForm);
      setShowForm(false);
    }
  };

  const destinationName = (review) => getById(review.destinationId)?.name || review.destination || "General";

  const counts = useMemo(() => {
    const base = { All: reviews.length, Approved: 0, Pending: 0, Hidden: 0 };
    reviews.forEach((review) => {
      if (base[review.status] !== undefined) base[review.status] += 1;
    });
    return base;
  }, [reviews]);

  const confirming = reviews.find((review) => review.id === confirmingId) || null;

  const filteredReviews = reviews.filter((review) => {
    const searchText = search.toLowerCase();
    const matchesSearch =
      String(review.customer || "").toLowerCase().includes(searchText) ||
      destinationName(review).toLowerCase().includes(searchText) ||
      String(review.review || "").toLowerCase().includes(searchText);
    const matchesStatus = statusFilter === "All" || review.status === statusFilter;
    const matchesRating = ratingFilter === "All" || review.rating === Number(ratingFilter);
    return matchesSearch && matchesStatus && matchesRating;
  });

  const state = AsyncState({ loading, error, onRetry: reload, className: "reviews-state" });

  const renderActions = (review) => (
    <div className="reviews-actions">
      {review.status !== "Approved" && (
        <button type="button" className="reviews-btn is-approve" onClick={() => updateStatus(review.id, "Approved")}>
          ✓ Approve
        </button>
      )}
      {review.status !== "Hidden" && (
        <button type="button" className="reviews-btn" onClick={() => updateStatus(review.id, "Hidden")}>
          Hide
        </button>
      )}
      <button type="button" className="reviews-btn is-danger" onClick={() => setConfirmingId(review.id)}>
        Delete
      </button>
    </div>
  );

  return (
    <div className="admin-reviews-page">
      <header className="admin-reviews-header">
        <div>
          <h1>Reviews</h1>
          <p>Approve, hide or remove customer reviews. Only approved reviews are shown on the website.</p>
        </div>
        <span className="reviews-total">{filteredReviews.length} shown</span>
      </header>

      <div className="reviews-tabs" role="tablist" aria-label="Review status">
        {["All", ...REVIEW_STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={statusFilter === status}
            className={`reviews-tab${statusFilter === status ? " is-active" : ""}`}
            onClick={() => setStatusFilter(status)}
          >
            {status}
            <span className="reviews-tab-count">{counts[status] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="reviews-toolbar">
        <input
          type="search"
          placeholder="Search reviewer, destination or text..."
          aria-label="Search reviews"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="reviews-toolbar-filter">
          <SearchSelect
            value={ratingFilter}
            onChange={setRatingFilter}
            options={[{ value: "All", label: "All ratings" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` }))]}
          />
        </div>
        <button type="button" className="reviews-btn is-approve" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Close" : "＋ Add review"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addReview} className="reviews-form">
          <label>
            Reviewer name
            <input type="text" placeholder="Reviewer name" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} />
          </label>
          <label>
            Destination
            <SearchSelect
              value={form.destinationId}
              onChange={(value) => setForm({ ...form, destinationId: value })}
              options={[{ value: "", label: "General (no destination)" }, ...destinations.map((d) => ({ value: d.id, label: d.name }))]}
              placeholder="Choose a destination"
            />
          </label>
          <label>
            Rating
            <SearchSelect
              value={String(form.rating)}
              onChange={(value) => setForm({ ...form, rating: value })}
              options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` }))}
            />
          </label>
          <label className="reviews-form-wide">
            Review text
            <textarea rows={3} placeholder="Review text" value={form.review} onChange={(e) => setForm({ ...form, review: e.target.value })} />
          </label>
          <button type="submit" className="reviews-btn is-approve reviews-form-submit">Save review</button>
        </form>
      )}

      {(actionError || formError) && <p className="reviews-alert" role="alert">{actionError || formError}</p>}

      {confirming && (
        <div className="reviews-confirm" role="alertdialog" aria-label="Confirm delete review">
          <p>
            Delete the review by <strong>{confirming.customer}</strong> about{" "}
            <strong>{destinationName(confirming)}</strong>? This cannot be undone.
          </p>
          <div className="reviews-confirm-actions">
            <button type="button" className="reviews-btn" onClick={() => setConfirmingId("")}>Cancel</button>
            <button type="button" className="reviews-btn is-danger" onClick={() => deleteReview(confirming)}>
              Delete review
            </button>
          </div>
        </div>
      )}

      {state || (filteredReviews.length === 0 ? (
        <div className="reviews-empty">
          {reviews.length
            ? "No reviews match these filters. Try another status tab, rating or search."
            : "No reviews yet. Customer reviews appear here once they are submitted."}
        </div>
      ) : (
        <div className="reviews-table-scroll">
          <table className="reviews-table">
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Destination</th>
                <th scope="col">Rating</th>
                <th scope="col">Review</th>
                <th scope="col">Submitted</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((review) => {
                const isOpen = expandedId === review.id;
                const text = String(review.review || "");
                const isLong = text.length > PREVIEW_LENGTH;
                return [
                  <tr className={`reviews-row${isOpen ? " is-open" : ""}`} key={review.id}>
                    <td>
                      <button
                        type="button"
                        className="reviews-customer"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? "" : review.id)}
                      >
                        <span className="reviews-caret" aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                        {review.customer || "Anonymous"}
                      </button>
                    </td>
                    <td>{destinationName(review)}</td>
                    <td>
                      <span className="reviews-stars" aria-hidden="true">{stars(review.rating)}</span>
                      <span className="reviews-rating-number">{Number(review.rating) || 0}/5</span>
                    </td>
                    <td className="reviews-preview">
                      {isLong && !isOpen ? `${text.slice(0, PREVIEW_LENGTH).trimEnd()}…` : text}
                    </td>
                    <td className="reviews-date">{formatDate(review.createdAt)}</td>
                    <td>
                      <span className={`reviews-badge is-${statusTone(review.status)}`}>{review.status}</span>
                    </td>
                    <td>{renderActions(review)}</td>
                  </tr>,
                  isOpen && (
                    <tr className="reviews-detail-row" key={`${review.id}-detail`}>
                      <td colSpan={7}>
                        <div className="reviews-detail">
                          <p className="reviews-detail-meta">
                            <strong>{review.customer || "Anonymous"}</strong> · {destinationName(review)} ·{" "}
                            {formatDate(review.createdAt)} · {Number(review.rating) || 0}/5
                          </p>
                          <blockquote className="reviews-detail-text">{text}</blockquote>
                          {renderActions(review)}
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
