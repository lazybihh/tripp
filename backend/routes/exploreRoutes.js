// EXPLORE PAGE              mounted at /api/explore
//
//   GET  /api/explore           the website              -> { content, categories }
//   GET  /api/explore/editor    Admin > Explore page -> content + saved + original
//   PUT  /api/explore           Admin saves changed fields
//   PUT  /api/explore/categories  Admin saves the Explore filter buttons (and updates every destination)
//   POST /api/explore/commit    Admin "Save permanently"
//   POST /api/explore/revert    Admin "Undo all"
//
// React side: frontend/src/services/exploreService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import ExploreContent, { exploreContentMeta } from "../models/ExploreContent.js";
import Destination from "../models/Destination.js";
import { HttpError } from "../middleware/errors.js";
import { slugify } from "../utils/slugify.js";



// ---- Inline controller logic: exploreController ----
// EXPLORE PAGE CONTENT
//
//   getExplore          the website      -> { content }
//   getExploreEditor    Admin > Explore page -> { content, saved, original }
//   saveExplore         Admin saves the fields that changed ({ values: { key: value } })
//   commitExplore       Admin "Save permanently"  ({ keys: [...] })
//   revertExplore       Admin "Undo all"          ({ keys: [...] })
// DESIGN LIMITS: the page is designed for exactly this many cards in each section.
// IMPORTANT: keep this the same as the limits in the admin editor (frontend/src/pages/admin/AdminExplore.jsx).
const LIMITS = {
  "explore.page.featured": 5
};

async function findPage() {
  const page = await ExploreContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Explore page content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

// ---------- CATEGORIES (the Explore filter buttons) ----------
// Destinations point at categories by id (destination.data.categories).
// A destination may use an id that is not in the saved list yet: it is added to the answer automatically.
function cleanCategories(values) {
  if (!Array.isArray(values)) return [];
  const usedIds = new Set();
  const usedNames = new Set();
  return values.map((value) => {
    const name = typeof value === "string" ? value.trim() : String(value?.name || "").trim();
    if (!name || usedNames.has(name.toLocaleLowerCase())) return null;
    const baseId = slugify(typeof value === "object" && value.id ? value.id : name);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) id = baseId + "-" + suffix++;
    usedIds.add(id);
    usedNames.add(name.toLocaleLowerCase());
    return { id, name };
  }).filter(Boolean);
}

async function categoriesWithUsed(page) {
  const categories = page.categories.map((category) => ({ id: category.id, name: category.name }));
  const known = new Set(categories.map((category) => category.id));
  const rows = await Destination.find({}, "data.category data.categories").sort({ position: 1 });
  rows.forEach((row) => {
    (row.data?.categories || []).forEach((id) => {
      if (known.has(id)) return;
      const name = row.data.category && slugify(row.data.category) === id
        ? row.data.category
        : id.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
      categories.push({ id, name });
      known.add(id);
    });
  });
  return categories;
}

export async function getExplore(req, res) {
  const page = await findPage();
  res.json({ content: page.content, categories: await categoriesWithUsed(page) });
}

export async function saveExploreCategories(req, res) {
  const page = await findPage();
  const next = req.body?.categories;
  if (!Array.isArray(next)) throw new HttpError(400, "Explore categories must be a list.");

  const names = next.map((category) => String(typeof category === "string" ? category : category?.name || "").trim());
  if (names.some((name) => !name)) throw new HttpError(400, "Category names cannot be empty.");
  if (new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) {
    throw new HttpError(400, "Category names must be unique.");
  }
  const givenIds = next.map((category) => (typeof category === "object" ? category?.id : "")).filter(Boolean);
  if (new Set(givenIds).size !== givenIds.length) throw new HttpError(400, "Category IDs must be unique.");

  const categories = cleanCategories(next);
  const allowedIds = new Set(categories.map((category) => category.id));
  const nameById = new Map(categories.map((category) => [category.id, category.name]));

  // destinations lose the categories that were removed, and "category" follows the first one
  const rows = await Destination.find({}, "id data.category data.categories");
  const operations = [];
  rows.forEach((row) => {
    const assigned = (row.data?.categories || []).filter((id) => allowedIds.has(id));
    const primary = assigned.length ? nameById.get(assigned[0]) : "";
    const before = JSON.stringify([row.data?.categories || [], row.data?.category || ""]);
    if (before === JSON.stringify([assigned, primary])) return;
    operations.push({
      updateOne: { filter: { id: row.id }, update: { $set: { "data.categories": assigned, "data.category": primary } } },
    });
  });
  if (operations.length) await Destination.bulkWrite(operations);

  page.categories = categories;
  await page.save();
  res.json({ categories: await categoriesWithUsed(page) });
}

export async function getExploreEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: exploreContentMeta });
}

export async function saveExplore(req, res) {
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

export async function commitExplore(req, res) {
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

export async function revertExplore(req, res) {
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

router.get("/", wrap(getExplore));
router.get("/editor", adminOnly, wrap(getExploreEditor));
router.put("/", adminOnly, wrap(saveExplore));
router.put("/categories", adminOnly, wrap(saveExploreCategories));
router.post("/commit", adminOnly, wrap(commitExplore));
router.post("/revert", adminOnly, wrap(revertExplore));

export default router;
