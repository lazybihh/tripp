// TRIP DRAFTS (customer login required)   mounted at /api/trip-drafts
//
//   GET    /api/trip-drafts/mine   the customer's draft, or null
//   POST   /api/trip-drafts        create or replace { data }
//   PUT    /api/trip-drafts/mine   create/update the single draft
//   PATCH  /api/trip-drafts/mine   update an existing draft
//   DELETE /api/trip-drafts/mine   delete the draft
//
// React side: frontend/src/services/tripService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { requireCustomer } from "../middleware/customerAuth.js";
import TripDraft from "../models/TripDraft.js";
import Destination from "../models/Destination.js";
import Settings from "../models/Settings.js";
import { HttpError } from "../middleware/errors.js";
import { newId } from "../utils/ids.js";
import { getPartyUnits, normalizeTripParty, withDefaults } from "../utils/plannerRules.js";
import { validatePickup } from "../utils/validate.js";
import { rebuildTripDetailsFromPlanner, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";



// ---- Inline controller logic: tripDraftController ----
// TRIP DRAFTS: the trip a signed-in customer is planning right now (one draft per customer).
const DRAFT_FIELDS = new Set([
  "destinationId", "destination", "country", "date", "days", "travellers", "adults", "kids", "kidAges",
  "timeOfDay", "travelType", "budget", "budgetPreference", "totalBudget", "stay", "transport", "interests",
  "activities", "image", "hotel", "itinerary", "unscheduled", "transportOption", "transportName",
  "transportClass", "transportPrice", "rooms", "extraBeds", "roomTypeId", "mealPlan", "foodSelections", "outbound", "return", "pickup",
]);

export function getDraftData(body) {
  const data = body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new HttpError(400, "Trip draft data must be an object.");
  }
  if (Buffer.byteLength(JSON.stringify(data), "utf8") > 100_000) {
    throw new HttpError(413, "Trip draft is too large.");
  }
  return Object.fromEntries(Object.entries(data).filter(([key]) => DRAFT_FIELDS.has(key)));
}

async function validateDraftData(data) {
  const rules = withDefaults((await Settings.findOne())?.plannerRules);
  let validated = data;
  if (validated.pickup !== undefined) {
    validated = { ...validated, pickup: validatePickup(validated.pickup, rules, { requireAddress: false, requireCity: false }) };
  }
  if (["adults", "kids", "kidAges", "timeOfDay"].some((field) => field in data)) {
    const result = normalizeTripParty(data, rules, { allowIncompleteAges: true, requireTime: true });
    if (!result.ok) throw new HttpError(400, result.message);
    validated = { ...data, ...result.party };
  }
  if (Number(validated.days) === 1) {
    validated = { ...validated, rooms: 0, extraBeds: 0, roomTypeId: "" };
  }
  for (const field of ["activities", "interests", "foodSelections", "kidAges", "itinerary", "unscheduled"]) {
    if (validated[field] !== undefined && !Array.isArray(validated[field])) throw new HttpError(400, `${field} must be a list.`);
    if (Array.isArray(validated[field]) && validated[field].length > 100) throw new HttpError(400, `${field} contains too many items.`);
  }
  if (Number(validated.days) > 1 && validated.rooms !== undefined && validated.rooms !== null && validated.rooms !== "" &&
    (!Number.isInteger(Number(validated.rooms)) || Number(validated.rooms) < 0 || Number(validated.rooms) > 50)) {
    throw new HttpError(400, "Room count must be a whole number from 0 to 50.");
  }
  if (Number(validated.days) > 1 && validated.extraBeds !== undefined && validated.extraBeds !== null && validated.extraBeds !== "" &&
    (!Number.isInteger(Number(validated.extraBeds)) || Number(validated.extraBeds) < 0 || Number(validated.extraBeds) > 100)) {
    throw new HttpError(400, "Extra bed count must be a whole number from 0 to 100.");
  }
  if (Array.isArray(validated.foodSelections) && validated.foodSelections.some((id) => typeof id !== "string" || id.length > 120)) {
    throw new HttpError(400, "Food selections must be valid option IDs.");
  }
  const destinationRow = await Destination.findOne({ id: validated.destinationId });
  if (validated.destinationId && !destinationRow) throw new HttpError(400, "Choose a valid destination.");
  const planner = destinationRow?.data?.planner;
  if (planner) {
    const rebuilt = rebuildTripDetailsFromPlanner(planner, validated, getPartyUnits(validated, rules)?.totalUnits);
    if (!rebuilt.ok) throw new HttpError(400, rebuilt.message);
    validated = rebuilt.trip;
    if (Array.isArray(validated.activities)) {
      const places = planner.places || [];
      validated = { ...validated, activities: resolvePlaceActivityKeys({ planner }, validated.activities) };
      validated.interests = [...new Set(places.filter((place) =>
        validated.activities.includes(String(place.id || place.name)) ||
        (place.activities || []).some((activity) => validated.activities.includes(`${place.id}:${activity.id}`)))
        .map((place) => place.interest).filter(Boolean))];
    }
    const hotel = validated.hotel;
    if (hotel?.rooms?.some((room) => room.id === "legacy-room") && String(validated.roomTypeId || "").startsWith("legacy-")) {
      validated.roomTypeId = "legacy-room";
    }
  }
  return validated;
}

function draftPartyFields(data) {
  const persisted = ["rooms", "extraBeds", "roomTypeId", "hotel", "mealPlan", "foodSelections", "outbound", "return", "pickup"];
  return {
    ...(data.adults !== undefined ? { adults: data.adults } : {}),
    ...(data.kids !== undefined ? { kids: data.kids } : {}),
    ...(data.kidAges !== undefined ? { kidAges: data.kidAges } : {}),
    ...(data.timeOfDay !== undefined ? { timeOfDay: data.timeOfDay } : {}),
    ...Object.fromEntries(persisted.filter((field) => data[field] !== undefined).map((field) => [field, data[field]])),
  };
}

function currentDraft(req) {
  return { customerId: req.customer.id };
}

function sendDraft(res, draft) {
  if (!draft) return res.json(null);
  const { id, data, createdAt, updatedAt } = draft.toJSON();
  return res.json({ id, data, createdAt, updatedAt });
}



export async function getDraft(req, res) {
  sendDraft(res, await TripDraft.findOne(currentDraft(req)));
}

export async function createDraft(req, res) {
  const data = await validateDraftData(getDraftData(req.body));
  const fields = draftPartyFields(data);
  let draft = await TripDraft.findOne(currentDraft(req));
  if (draft) {
    draft.data = data;
    Object.assign(draft, fields);
    await draft.save();
    return sendDraft(res, draft);
  }

  try {
    draft = await TripDraft.create({
      id: newId("TD"),
      customerId: req.customer.id,
      data,
      ...fields,
    });
    return res.status(201).json({
      id: draft.id,
      data: draft.data,
      createdAt: draft.createdAt,
      updatedAt: draft.updatedAt,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    draft = await TripDraft.findOneAndUpdate(
      currentDraft(req),
      { $set: { data, ...fields } },
      { new: true, runValidators: true }
    );
    if (!draft) throw error;
    return sendDraft(res, draft);
  }
}

export async function putDraft(req, res) {
  const data = await validateDraftData(getDraftData(req.body));
  const fields = draftPartyFields(data);
  let draft;
  try {
    draft = await TripDraft.findOneAndUpdate(
      currentDraft(req),
      {
        $set: { data, ...fields },
        $setOnInsert: { id: newId("TD"), customerId: req.customer.id },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    draft = await TripDraft.findOneAndUpdate(
      currentDraft(req),
      { $set: { data, ...fields } },
      { new: true, runValidators: true }
    );
    if (!draft) throw error;
  }
  sendDraft(res, draft);
}

export async function patchDraft(req, res) {
  const data = await validateDraftData(getDraftData(req.body));
  const fields = draftPartyFields(data);
  const draft = await TripDraft.findOneAndUpdate(
    currentDraft(req),
    { $set: { data, ...fields } },
    { new: true, runValidators: true }
  );
  if (!draft) throw new HttpError(404, "Trip draft not found.");
  sendDraft(res, draft);
}

export async function deleteDraft(req, res) {
  await TripDraft.deleteOne(currentDraft(req));
  res.json({ ok: true });
}


const router = Router();

router.use(requireCustomer);

router.get("/mine", wrap(getDraft));
router.post("/", wrap(createDraft));
router.put("/mine", wrap(putDraft));
router.patch("/mine", wrap(patchDraft));
router.delete("/mine", wrap(deleteDraft));

export default router;
