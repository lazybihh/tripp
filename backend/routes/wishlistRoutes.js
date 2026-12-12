// WISHLIST                  mounted at /api/wishlist
//
//   Texts of the wishlist drawer (anyone can read, Admin edits):
//   GET  /api/wishlist/content, GET /content/editor, PUT /content, POST /content/commit, POST /content/revert
//
//   Saved destinations (customer login required):
//   GET    /api/wishlist/mine                       list saved destinations
//   GET    /api/wishlist/check/:destinationId       is it saved?
//   POST   /api/wishlist                            add { destinationId } (safe to repeat)
//   DELETE /api/wishlist/mine                       clear the wishlist
//   DELETE /api/wishlist/:destinationId             remove one
//
// React side: frontend/src/services/wishlistService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import { requireCustomer } from "../middleware/customerAuth.js";
import Destination from "../models/Destination.js";
import WishlistItem from "../models/WishlistItem.js";
import { HttpError } from "../middleware/errors.js";
import { requireText } from "../utils/validate.js";
import WishlistContent, { wishlistContentMeta } from "../models/WishlistContent.js";




// ---- Inline controller logic: wishlistController ----
// WISHLIST: destinations a signed-in customer saved.
export async function listMyWishlist(req, res) {
  res.json(await WishlistItem.find({ customerId: req.customer.id }).sort({ createdAt: -1 }));
}

export async function checkWishlist(req, res) {
  const destinationId = requireText(req.params.destinationId, "Destination", { max: 120 });
  const wishlisted = await WishlistItem.exists({ customerId: req.customer.id, destinationId });
  res.json({ wishlisted: Boolean(wishlisted) });
}

export async function addToWishlist(req, res) {
  const destinationId = requireText(req.body?.destinationId, "Destination", { max: 120 });
  const destination = await Destination.exists({ id: destinationId, published: { $ne: false } });
  if (!destination) throw new HttpError(404, "Destination not found.");

  let item;
  try {
    item = await WishlistItem.findOneAndUpdate(
      { customerId: req.customer.id, destinationId },
      { $setOnInsert: { customerId: req.customer.id, destinationId } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    item = await WishlistItem.findOne({ customerId: req.customer.id, destinationId });
    if (!item) throw error;
  }
  res.status(200).json(item);
}

export async function clearWishlist(req, res) {
  await WishlistItem.deleteMany({ customerId: req.customer.id });
  res.json({ ok: true });
}

export async function removeFromWishlist(req, res) {
  const destinationId = requireText(req.params.destinationId, "Destination", { max: 120 });
  await WishlistItem.deleteOne({ customerId: req.customer.id, destinationId });
  res.json({ ok: true });
}


// ---- Inline controller logic: wishlistContentController ----
// WISHLIST DRAWER CONTENT
//
//   getWishlistDrawer          the website      -> { content }
//   getWishlistDrawerEditor    Admin > Wishlist drawer -> { content, saved, original }
//   saveWishlistDrawer         Admin saves the fields that changed ({ values: { key: value } })
//   commitWishlistDrawer       Admin "Save permanently"  ({ keys: [...] })
//   revertWishlistDrawer       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await WishlistContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Wishlist drawer content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getWishlistDrawer(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getWishlistDrawerEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: wishlistContentMeta });
}

export async function saveWishlistDrawer(req, res) {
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

export async function commitWishlistDrawer(req, res) {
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

export async function revertWishlistDrawer(req, res) {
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

// drawer texts first: they do not need a login
router.get("/content", wrap(getWishlistDrawer));
router.get("/content/editor", adminOnly, wrap(getWishlistDrawerEditor));
router.put("/content", adminOnly, wrap(saveWishlistDrawer));
router.post("/content/commit", adminOnly, wrap(commitWishlistDrawer));
router.post("/content/revert", adminOnly, wrap(revertWishlistDrawer));

router.use(requireCustomer);

router.get("/mine", wrap(listMyWishlist));
router.get("/check/:destinationId", wrap(checkWishlist));
router.post("/", wrap(addToWishlist));
router.delete("/mine", wrap(clearWishlist));
router.delete("/:destinationId", wrap(removeFromWishlist));

export default router;
