// REVIEWS                   mounted at /api/reviews
//
//   POST   /api/reviews/submit      destination page -> signed-in customer sends a review (starts as "Pending")
//   GET    /api/reviews/approved    destination page -> approved reviews of one destination (?destinationId=goa)
//   GET    /api/reviews/mine        Account page -> this customer's reviews
//
//   Admin (Admin > Reviews):
//   GET /api/reviews, GET /:id, POST /, PATCH /:id, DELETE /:id
//
// React side: frontend/src/services/reviewService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import { requireCustomer } from "../middleware/customerAuth.js";
import { submitLimit } from "../middleware/limits.js";
import Review from "../models/Review.js";
import { HttpError } from "../middleware/errors.js";
import { requireText, requireRating, pick } from "../utils/validate.js";
import { newId } from "../utils/ids.js";



// ---- Inline controller logic: reviewController ----
// REVIEWS
// ---------- A SIGNED-IN CUSTOMER SENDS A REVIEW ----------
export async function submitReview(req, res) {
  const destinationId = requireText(req.body?.destinationId, "Destination", { max: 80 });
  const existing = await Review.findOne({ customerId: req.customer.id, destinationId });
  if (existing) throw new HttpError(409, "You have already reviewed this destination.");

  const review = await Review.create({
    id: newId("RV"),
    destinationId,
    customerId: req.customer.id,
    customer: req.customer.name,
    rating: requireRating(req.body?.rating),
    review: requireText(req.body?.review, "Review", { max: 1500 }),
    status: "Pending", // always Pending: the admin must approve it first
  });
  res.status(201).json(review);
}

export async function listMyReviews(req, res) {
  const reviews = await Review.find({
    $or: [
      { customerId: req.customer.id },
      { customerId: { $in: ["", null] }, customer: req.customer.name },
    ],
  }).sort({ createdAt: -1 });
  res.json(reviews);
}

// ---------- SHOW APPROVED REVIEWS ----------
export async function listApprovedReviews(req, res) {
  const destinationId = String(req.query.destinationId || "");
  const reviews = await Review.find({ status: "Approved", destinationId: destinationId })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(reviews);
}

// ---------- ADMIN ----------
const ADMIN_FIELDS = ["destinationId", "customer", "rating", "review", "status"];

export async function listReviews(req, res) {
  res.json(await Review.find().sort({ createdAt: -1 }));
}

export async function getReview(req, res) {
  const review = await Review.findOne({ id: req.params.id });
  if (!review) throw new HttpError(404, "Not found");
  res.json(review);
}

export async function createReview(req, res) {
  const data = pick(req.body, ADMIN_FIELDS);
  const hasId = typeof req.body?.id === "string" && req.body.id !== "";
  data.id = hasId ? req.body.id : newId("RV");
  res.status(201).json(await Review.create(data));
}

export async function updateReview(req, res) {
  const review = await Review.findOneAndUpdate(
    { id: req.params.id },
    { $set: pick(req.body, ADMIN_FIELDS) },
    { new: true, runValidators: true }
  );
  if (!review) throw new HttpError(404, "This record no longer exists.");
  res.json(review);
}

export async function deleteReview(req, res) {
  await Review.deleteOne({ id: req.params.id });
  res.json({ ok: true });
}


const router = Router();

router.post("/submit", requireCustomer, submitLimit, wrap(submitReview));
router.get("/mine", requireCustomer, wrap(listMyReviews));
router.get("/approved", wrap(listApprovedReviews));

router.get("/", adminOnly, wrap(listReviews));
router.get("/:id", adminOnly, wrap(getReview));
router.post("/", adminOnly, wrap(createReview));
router.patch("/:id", adminOnly, wrap(updateReview));
router.delete("/:id", adminOnly, wrap(deleteReview));

export default router;
