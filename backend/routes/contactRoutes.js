// CONTACT PAGE              mounted at /api/contact
//
//   GET  /api/contact           the website              -> the page content
//   GET  /api/contact/editor    Admin > Contact page -> content + saved + original
//   PUT  /api/contact           Admin saves changed fields
//   POST /api/contact/commit    Admin "Save permanently"
//   POST /api/contact/revert    Admin "Undo all"
//
// React side: frontend/src/services/contactService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import ContactContent, { contactContentMeta } from "../models/ContactContent.js";
import { HttpError } from "../middleware/errors.js";



// ---- Inline controller logic: contactController ----
// CONTACT PAGE CONTENT
//
//   getContact          the website      -> { content }
//   getContactEditor    Admin > Contact page -> { content, saved, original }
//   saveContact         Admin saves the fields that changed ({ values: { key: value } })
//   commitContact       Admin "Save permanently"  ({ keys: [...] })
//   revertContact       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await ContactContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Contact page content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getContact(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getContactEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: contactContentMeta });
}

export async function saveContact(req, res) {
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

export async function commitContact(req, res) {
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

export async function revertContact(req, res) {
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

router.get("/", wrap(getContact));
router.get("/editor", adminOnly, wrap(getContactEditor));
router.put("/", adminOnly, wrap(saveContact));
router.post("/commit", adminOnly, wrap(commitContact));
router.post("/revert", adminOnly, wrap(revertContact));

export default router;
