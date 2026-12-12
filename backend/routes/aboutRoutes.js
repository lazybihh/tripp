// ABOUT US PAGE              mounted at /api/about
//
//   GET  /api/about           the website              -> the page content
//   GET  /api/about/editor    Admin > About Us page -> content + saved + original
//   PUT  /api/about           Admin saves changed fields
//   POST /api/about/commit    Admin "Save permanently"
//   POST /api/about/revert    Admin "Undo all"
//
// React side: frontend/src/services/aboutService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import AboutContent, { defaultAboutContent, aboutContentMeta } from "../models/AboutContent.js";
import { HttpError } from "../middleware/errors.js";



// ---- Inline controller logic: aboutController ----
// ABOUT US PAGE CONTENT
//
//   getAbout          the website      -> { content }
//   getAboutEditor    Admin > About Us page -> { content, saved, original }
//   saveAbout         Admin saves the fields that changed ({ values: { key: value } })
//   commitAbout       Admin "Save permanently"  ({ keys: [...] })
//   revertAbout       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await AboutContent.findOne();
  if (!page) {
    throw new HttpError(503, "The About Us page content is missing from the database. Restart the backend to create the default content.");
  }

  let changed = false;
  const content = { ...(page.content || {}) };
  const saved = { ...(page.saved || {}) };
  const original = { ...(page.original || {}) };

  for (const [key, value] of Object.entries(defaultAboutContent)) {
    if (!(key in original)) {
      original[key] = value;
      changed = true;
    }
    if (!(key in saved)) {
      saved[key] = value;
      changed = true;
    }
    if (!(key in content)) {
      content[key] = value;
      changed = true;
    }
  }

  if (changed) {
    page.content = content;
    page.saved = saved;
    page.original = original;
    page.markModified("content");
    page.markModified("saved");
    page.markModified("original");
    await page.save();
  }

  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getAbout(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getAboutEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: aboutContentMeta });
}

export async function saveAbout(req, res) {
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

export async function commitAbout(req, res) {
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

export async function revertAbout(req, res) {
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

router.get("/", wrap(getAbout));
router.get("/editor", adminOnly, wrap(getAboutEditor));
router.put("/", adminOnly, wrap(saveAbout));
router.post("/commit", adminOnly, wrap(commitAbout));
router.post("/revert", adminOnly, wrap(revertAbout));

export default router;
