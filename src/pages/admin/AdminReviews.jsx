// AdminReviews: Application module for pages/admin/AdminReviews.jsx.
import { useState } from "react";
import { AsyncState, SearchSelect } from "../../components/SharedUi";
import { useDestinations } from "../../services/destinationService";
import { REVIEW_STATUSES, reviewsService } from "../../services/reviewService";
import { formatDate } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminReviews.css";

const emptyForm = { customer: "", destinationId: "", rating: 5, review: "" };

export default function AdminReviews() {
  const { items: reviews, loading, error, reload } = useCollection(reviewsService);
  const { destinations, getById } = useDestinations();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const { error: actionError, run } = useAction();
  const [formError, setFormError] = useState("");

  const updateStatus = (id, status) => run(() => reviewsService.update(id, { status }));

  const deleteReview = (id) => {
    if (window.confirm("Are you sure you want to delete this review?")) {
      run(() => reviewsService.remove(id));
    }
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

  const state = AsyncState({ loading, error, onRetry: reload, className: "no-reviews" });

  return (
    <div className="admin-reviews-page">

      {/* HEADER */}
      <div className="admin-reviews-header">
        <div>
          <h1>Reviews</h1>
          <p>Manage customer reviews and ratings</p>
        </div>

        <div className="reviews-total">
          {filteredReviews.length} Reviews
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="reviews-toolbar">

        <input
          type="text"
          placeholder="Search reviews..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
        />

        <SearchSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={[{ value: "All", label: "All Status" }, ...REVIEW_STATUSES]}
        />

        <SearchSelect
          value={ratingFilter}
          onChange={setRatingFilter}
          options={[{ value: "All", label: "All Ratings" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} Star${n > 1 ? "s" : ""}` }))]}
        />

      </div>

      <div style={{ margin: "0 0 14px" }}>
        <button type="button" className="review-approve" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Close" : "＋ Add review"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addReview} className="admin-review-card" style={{ display: "grid", gap: 10, marginBottom: 14 }}>
          <input type="text" placeholder="Reviewer name" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} />
          <SearchSelect
            value={form.destinationId}
            onChange={(value) => setForm({ ...form, destinationId: value })}
            options={[{ value: "", label: "General (no destination)" }, ...destinations.map((d) => ({ value: d.id, label: d.name }))]}
            placeholder="Choose a destination"
          />
          <SearchSelect
            value={String(form.rating)}
            onChange={(value) => setForm({ ...form, rating: value })}
            options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} Star${n > 1 ? "s" : ""}` }))}
          />
          <textarea rows={3} placeholder="Review text" value={form.review} onChange={(e) => setForm({ ...form, review: e.target.value })} />
          <button type="submit" className="review-approve">Save review</button>
        </form>
      )}

      {(actionError || formError) && <p role="alert" style={{ color: "#c0392b" }}>{actionError || formError}</p>}

      {/* REVIEWS */}
      <div className="reviews-list">

        {state || (filteredReviews.length > 0 ? (
          filteredReviews.map((review) => (
            <div
              className="admin-review-card"
              key={review.id}
            >

              <div className="review-top">

                <div className="review-user">
                  <div className="review-avatar">
                    👤
                  </div>

                  <div>
                    <h3>{review.customer}</h3>
                    <span>
                      {destinationName(review)}
                    </span>
                  </div>
                </div>

                <div className="review-rating">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>

              </div>

              <div className="review-date">
                {formatDate(review.createdAt)}
              </div>

              <p className="review-text">
                "{review.review}"
              </p>

              <div className="review-bottom">

                <span
                  className={`review-status ${review.status
                    .toLowerCase()}`}
                >
                  {review.status}
                </span>

                <div className="review-actions">

                  {review.status !== "Approved" && (
                    <button
                      className="review-approve"
                      onClick={() =>
                        updateStatus(
                          review.id,
                          "Approved"
                        )
                      }
                    >
                      ✓ Approve
                    </button>
                  )}

                  {review.status !== "Hidden" && (
                    <button
                      className="review-hide"
                      onClick={() =>
                        updateStatus(
                          review.id,
                          "Hidden"
                        )
                      }
                    >
                      Hide
                    </button>
                  )}

                  <button
                    className="review-delete"
                    onClick={() =>
                      deleteReview(review.id)
                    }
                  >
                    Delete
                  </button>

                </div>

              </div>

            </div>
          ))
        ) : (
          <div className="no-reviews">
            {reviews.length ? "No reviews match your filters" : "No reviews yet."}
          </div>
        ))}

      </div>
    </div>
  );
}