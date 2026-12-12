// FAQS PAGE              mounted at /api/faq
//
//   GET  /api/faq           the website              -> the page content
//   GET  /api/faq/editor    Admin > FAQs page -> content + saved + original
//   PUT  /api/faq           Admin saves changed fields
//   POST /api/faq/commit    Admin "Save permanently"
//   POST /api/faq/revert    Admin "Undo all"
//
// React side: frontend/src/services/faqService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import FaqContent, { faqContentMeta } from "../models/FaqContent.js";
import { HttpError } from "../middleware/errors.js";



// ---- Inline controller logic: faqController ----
// FAQS PAGE CONTENT
//
//   getFaq          the website      -> { content }
//   getFaqEditor    Admin > FAQs page -> { content, saved, original }
//   saveFaq         Admin saves the fields that changed ({ values: { key: value } })
//   commitFaq       Admin "Save permanently"  ({ keys: [...] })
//   revertFaq       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await FaqContent.findOne();
  if (!page) {
    throw new HttpError(503, "The FAQs page content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getFaq(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getFaqEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: faqContentMeta });
}

export async function saveFaq(req, res) {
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

export async function commitFaq(req, res) {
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

export async function revertFaq(req, res) {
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

router.get("/", wrap(getFaq));
router.get("/editor", adminOnly, wrap(getFaqEditor));
router.put("/", adminOnly, wrap(saveFaq));
router.post("/commit", adminOnly, wrap(commitFaq));
router.post("/revert", adminOnly, wrap(revertFaq));

export default router;
