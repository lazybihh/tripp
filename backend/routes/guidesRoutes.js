// GUIDES PAGE              mounted at /api/guides
//
//   GET  /api/guides           the website              -> the page content
//   GET  /api/guides/editor    Admin > Guides page -> content + saved + original
//   PUT  /api/guides           Admin saves changed fields
//   POST /api/guides/commit    Admin "Save permanently"
//   POST /api/guides/revert    Admin "Undo all"
//
// React side: frontend/src/services/guidesService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import GuidesContent, { guidesContentMeta } from "../models/GuidesContent.js";
import { HttpError } from "../middleware/errors.js";



// ---- Inline controller logic: guidesController ----
// GUIDES PAGE CONTENT
//
//   getGuides          the website      -> { content }
//   getGuidesEditor    Admin > Guides page -> { content, saved, original }
//   saveGuides         Admin saves the fields that changed ({ values: { key: value } })
//   commitGuides       Admin "Save permanently"  ({ keys: [...] })
//   revertGuides       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await GuidesContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Guides page content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getGuides(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getGuidesEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: guidesContentMeta });
}

export async function saveGuides(req, res) {
  const page = await findPage();
  const values = req.body?.values;
  if (!values || typeof values !== "object" || Array.isArray(values)) {
    throw new HttpError(400, "values must be an object.");
  }

  const content = { ...page.content };
  for (const key of Object.keys(values)) {
    if (!(key in page.original)) throw new HttpError(400, 'Unknown field "' + key + '".');
    content[key] = values[key];
  }

  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ ok: true });
}

export async function commitGuides(req, res) {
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

export async function revertGuides(req, res) {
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

router.get("/", wrap(getGuides));
router.get("/editor", adminOnly, wrap(getGuidesEditor));
router.put("/", adminOnly, wrap(saveGuides));
router.post("/commit", adminOnly, wrap(commitGuides));
router.post("/revert", adminOnly, wrap(revertGuides));

export default router;
