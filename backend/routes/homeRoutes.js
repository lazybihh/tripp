// HOME PAGE              mounted at /api/home
//
//   GET  /api/home           the website              -> the page content
//   GET  /api/home/editor    Admin > Home page -> content + saved + original
//   PUT  /api/home           Admin saves changed fields
//   POST /api/home/commit    Admin "Save permanently"
//   POST /api/home/revert    Admin "Undo all"
//
// React side: frontend/src/services/homeService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import HomeContent, { homeContentMeta } from "../models/HomeContent.js";
import { HttpError } from "../middleware/errors.js";



// ---- Inline controller logic: homeController ----
// HOME PAGE CONTENT
//
//   getHome          the website      -> { content }
//   getHomeEditor    Admin > Home page -> { content, saved, original }
//   saveHome         Admin saves the fields that changed ({ values: { key: value } })
//   commitHome       Admin "Save permanently"  ({ keys: [...] })
//   revertHome       Admin "Undo all"          ({ keys: [...] })
// DESIGN LIMITS: the page is designed for exactly this many cards in each section.
// IMPORTANT: keep this the same as the limits in the admin editor (frontend/src/pages/admin/AdminHome.jsx).
const LIMITS = {
  "home.mood.moods": 6,
  "home.popular.destinations": 6,
  "home.tape.destinations": 10,
  "home.detours.detours": 4,
  "home.notes.notes": 3,
  "home.before.beforeItems": 4
};

async function findPage() {
  const page = await HomeContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Home page content is missing from the database. Restart the backend to create the default content.");
  }
  // Existing sites predate the optional mobile artwork.
  for (const field of ["content", "saved", "original"]) {
    if (!Object.hasOwn(page[field], "home.hero.mobileBanner")) {
      page[field] = { ...page[field], "home.hero.mobileBanner": "" };
    }
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getHome(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getHomeEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: homeContentMeta });
}

export async function saveHome(req, res) {
  const page = await findPage();
  const values = req.body?.values;
  if (!values || typeof values !== "object" || Array.isArray(values)) {
    throw new HttpError(400, "values must be an object.");
  }

  const content = { ...page.content };
  for (const key of Object.keys(values)) {
    if (!(key in page.original)) throw new HttpError(400, 'Unknown field "' + key + '".');
    // a list longer than its design limit is refused, but only if THIS save changed it
    // (so old data that was already too long never blocks other saves)
    const max = LIMITS[key];
    const value = values[key];
    if (max && Array.isArray(value) && value.length > max && JSON.stringify(value) !== JSON.stringify(page.content[key])) {
      throw new HttpError(400, "This section can hold at most " + max + " cards. Remove one before adding another.");
    }
    content[key] = values[key];
  }

  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ ok: true });
}

export async function commitHome(req, res) {
  const page = await findPage();
  const saved = { ...page.saved };
  for (const key of keysFrom(req.body)) {
    if (key in page.content) saved[key] = page.content[key];
  }
  page.saved = saved;
  page.markModified("saved");
  await page.save();
  res.json({ saved: page.saved });
}

export async function revertHome(req, res) {
  const page = await findPage();
  const content = { ...page.content };
  for (const key of keysFrom(req.body)) {
    if (key in page.saved) content[key] = page.saved[key];
    else if (key in page.original) content[key] = page.original[key];
  }
  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ content: page.content });
}


const router = Router();

router.get("/", wrap(getHome));
router.get("/editor", adminOnly, wrap(getHomeEditor));
router.put("/", adminOnly, wrap(saveHome));
router.post("/commit", adminOnly, wrap(commitHome));
router.post("/revert", adminOnly, wrap(revertHome));

export default router;
