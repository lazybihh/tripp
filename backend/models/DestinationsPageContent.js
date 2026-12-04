// The editable text, images and lists of the Destinations page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "destinations.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const destinationsPageContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const DestinationsPageContent = mongoose.model("DestinationsPageContent", destinationsPageContentSchema);

export default DestinationsPageContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Destinations page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultDestinationsPageContent = {
  "destinations.page.sec1": true,
  "destinations.page.text1": "AI TRIP / DESTINATIONS",
  "destinations.page.text2": "The world",
  "destinations.page.text3": "is",
  "destinations.page.text4": "waiting.",
  "destinations.page.text5": "A collection of places worth leaving home for. Discover destinations by feeling, not just by map.",
  "destinations.page.ph1": "Find a destination...",
  "destinations.page.sec2": true,
  "destinations.page.text6": "DESTINATION INDEX",
  "destinations.page.sec3": true,
  "destinations.page.text7": "STARTING FROM",
  "destinations.page.text8": "Discover place",
  "destinations.page.sec4": true,
  "destinations.page.text9": "THE COLLECTION",
  "destinations.page.text10": "More places, more stories.",
  "destinations.page.text11": "Every mood has a place. Every place has its own way to experience India.",
  "destinations.page.text12": "Explore"
};
