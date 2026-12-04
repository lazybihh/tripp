// The editable text, images and lists of the Wishlist drawer. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "wishlist.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const wishlistContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const WishlistContent = mongoose.model("WishlistContent", wishlistContentSchema);

export default WishlistContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Wishlist drawer. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultWishlistContent = {
  "wishlist.main.text1": "YOUR COLLECTION",
  "wishlist.main.text2": "Wishlist",
  "wishlist.main.tip1": "Close wishlist",
  "wishlist.main.text3": "Nothing saved",
  "wishlist.main.text4": "yet.",
  "wishlist.main.text5": "Save destinations you love and they'll appear here.",
  "wishlist.main.link1": "/explore",
  "wishlist.main.text6": "Explore destinations",
  "wishlist.main.text7": "View",
  "wishlist.main.link2": "/explore",
  "wishlist.main.text8": "Discover more",
  "wishlist.main.link3": "/trip-plan",
  "wishlist.main.text9": "Plan my trip"
};
