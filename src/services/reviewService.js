// Purpose: Handles review submission, moderation statuses, and review queries.
import { createCollection } from "./storage";
import { API_MODE, api } from "./api";
import { authService } from "./authService";
/* ---------------------------------------------------------
   REVIEWS    { id, destinationId, customerId, customer, rating 1-5, review,
                status: Approved | Pending | Hidden, createdAt }
--------------------------------------------------------- */
export const REVIEW_STATUSES = ["Approved", "Pending", "Hidden"];
const reviewStore = createCollection("siteReviews_v1", { idPrefix: "RV", endpoint: "/reviews" });

export const reviewsService = {
  ...reviewStore,
  // signed-in customers send a review; it stays "Pending" until the admin approves it
  async submit({ destinationId, rating, review }) {
    const data = { destinationId, rating: Number(rating), review: String(review || "").trim() };
    // BACKEND CALL: POST /api/reviews/submit  -> server/routes/reviews.js (saved as Pending)
    if (API_MODE) return api("/reviews/submit", { method: "POST", body: data });
    const session = await authService.getSession();
    if (!session) throw new Error("Please log in to write a review.");
    return reviewStore.create({
      ...data,
      customer: session.name,
      customerId: session.id,
      status: "Pending",
    });
  },
  async listMine() {
    if (API_MODE) {
      // BACKEND CALL: GET /api/reviews/mine  -> server/routes/reviews.js
      return api("/reviews/mine");
    }
    const session = await authService.getSession();
    if (!session) return [];
    const name = String(session.name || "").trim().toLowerCase();
    return (await reviewStore.list()).filter((review) =>
      review.customerId === session.id ||
      (!review.customerId && String(review.customer || "").trim().toLowerCase() === name)
    );
  },
  // only approved reviews are shown on the website
  async listApproved(destinationId) {
    // BACKEND CALL: GET /api/reviews/approved?destinationId=...  -> server/routes/reviews.js
    if (API_MODE) return api(`/reviews/approved?destinationId=${encodeURIComponent(destinationId)}`);
    return (await reviewStore.list()).filter((r) => r.status === "Approved" && r.destinationId === destinationId);
  },
};
