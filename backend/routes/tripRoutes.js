// TRIP PACKAGES (admin only)   mounted at /api/trips
//
//   GET /api/trips, GET /:id, POST /, PATCH /:id, DELETE /:id
//
// React side: frontend/src/services/tripService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Trip from "../models/Trip.js";
import { HttpError } from "../middleware/errors.js";
import { pick } from "../utils/validate.js";
import { newId } from "../utils/ids.js";



// ---- Inline controller logic: tripController ----
// TRIP PACKAGES (Admin > Trips)
const ADMIN_FIELDS = ["name", "location", "duration", "price", "status"];

export async function listTrips(req, res) {
  res.json(await Trip.find().sort({ createdAt: -1 }));
}

export async function getTrip(req, res) {
  const trip = await Trip.findOne({ id: req.params.id });
  if (!trip) throw new HttpError(404, "Not found");
  res.json(trip);
}

export async function createTrip(req, res) {
  const data = pick(req.body, ADMIN_FIELDS);
  const hasId = typeof req.body?.id === "string" && req.body.id !== "";
  data.id = hasId ? req.body.id : newId("TR");
  res.status(201).json(await Trip.create(data));
}

export async function updateTrip(req, res) {
  const trip = await Trip.findOneAndUpdate(
    { id: req.params.id },
    { $set: pick(req.body, ADMIN_FIELDS) },
    { new: true, runValidators: true }
  );
  if (!trip) throw new HttpError(404, "This record no longer exists.");
  res.json(trip);
}

export async function deleteTrip(req, res) {
  await Trip.deleteOne({ id: req.params.id });
  res.json({ ok: true });
}


const router = Router();

router.get("/", adminOnly, wrap(listTrips));
router.get("/:id", adminOnly, wrap(getTrip));
router.post("/", adminOnly, wrap(createTrip));
router.patch("/:id", adminOnly, wrap(updateTrip));
router.delete("/:id", adminOnly, wrap(deleteTrip));

export default router;
