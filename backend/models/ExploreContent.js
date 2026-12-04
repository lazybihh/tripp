// The editable text, images and lists of the Explore page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "explore.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const exploreContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
    // the Explore filter buttons: [{ id: "beach", name: "Beach" }]. Destinations point at these ids.
    categories: { type: [{ _id: false, id: String, name: String }], default: [] },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const ExploreContent = mongoose.model("ExploreContent", exploreContentSchema);

export default ExploreContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Explore page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultExploreContent = {
  "explore.page.featured": [
    "goa",
    "manali",
    "jaipur",
    "kerala",
    "rishikesh"
  ],
  "explore.page.sec1": true,
  "explore.page.img1": "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2200&q=95",
  "explore.page.alt1": "Beautiful mountain travel destination",
  "explore.page.text1": "DISCOVER YOUR NEXT ESCAPE",
  "explore.page.text2": "Go somewhere",
  "explore.page.text3": "worth remembering.",
  "explore.page.text4": "Beautiful places, unforgettable experiences and journeys designed around the way you want to travel.",
  "explore.page.ph1": "Search a destination, place or experience...",
  "explore.page.text5": "Explore",
  "explore.page.text6": "✦ Curated destinations",
  "explore.page.text7": "✦ Local experiences",
  "explore.page.text8": "✦ Smart trip planning",
  "explore.page.sec2": true,
  "explore.page.text9": "TRENDING NOW",
  "explore.page.text10": "Places people are dreaming about.",
  "explore.page.link1": "/explore",
  "explore.page.text11": "View all destinations",
  "explore.page.sec3": true,
  "explore.page.text12": "CURATED FOR YOU",
  "explore.page.text13": "Find your next favourite place.",
  "explore.page.text14": "STARTING FROM",
  "explore.page.text15": "View details",
  "explore.page.text16": "No destinations found",
  "explore.page.text17": "Try another destination or category.",
  "explore.page.text18": "Reset search"
};

// The Explore filter buttons. Each destination points at one of these ids.
export const defaultExploreCategories = [
  {
    "id": "beach",
    "name": "Beach"
  },
  {
    "id": "mountains",
    "name": "Mountains"
  },
  {
    "id": "heritage",
    "name": "Heritage"
  },
  {
    "id": "nature",
    "name": "Nature"
  },
  {
    "id": "adventure",
    "name": "Adventure"
  },
  {
    "id": "romantic",
    "name": "Romantic"
  }
];
