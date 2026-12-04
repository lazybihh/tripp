// TRIP FORM (Plan Trip page banner)     mounted at /api/trip-form
//
//   GET /api/trip-form    the website      -> { content }
//   PUT /api/trip-form    Admin > Form     -> { values: { "tripform.banner.default": url, "tripform.banner.<destinationId>": url } }
//                         an empty url removes that destination's own banner (it falls back to the default)
//
// React side: frontend/src/services/tripFormService.js
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Destination from "../models/Destination.js";
import TripFormContent from "../models/TripFormContent.js";

const DEFAULT_KEY = "tripform.banner.default";
const PREFIX = "tripform.banner.";
const MAX_URL = 2048;

async function findPage() {
  const page = await TripFormContent.findOne();
  if (!page) throw new HttpError(503, "The Form content is missing from the database. Restart the backend to create the default content.");
  return page;
}

export async function getTripForm(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function saveTripForm(req, res) {
  const page = await findPage();
  const values = req.body?.values;
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new HttpError(400, "values must be an object.");

  const content = { ...page.content };
  for (const [key, value] of Object.entries(values)) {
    if (!key.startsWith(PREFIX) || key.length === PREFIX.length) throw new HttpError(400, 'Unknown field "' + key + '".');
    if (typeof value !== "string" || value.length > MAX_URL) throw new HttpError(400, "A banner must be a link or an uploaded file (max " + MAX_URL + " characters).");
    const url = value.trim();
    if (key === DEFAULT_KEY) {
      if (!url) throw new HttpError(400, "The default banner cannot be empty.");
      content[key] = url;
      continue;
    }
    const destinationId = key.slice(PREFIX.length);
    if (!(await Destination.exists({ id: destinationId }))) throw new HttpError(400, 'Unknown destination "' + destinationId + '".');
    if (url) content[key] = url;
    else delete content[key];
  }

  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ ok: true, content: page.content });
}

const router = Router();
router.get("/", wrap(getTripForm));
router.put("/", adminOnly, wrap(saveTripForm));

export default router;
