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

// Admin editor field definitions for this page.
export const exploreContentMeta = {
  "explore.page.featured": {
    "type": "destpicks",
    "label": "Featured destinations (Trending now)",
    "page": "explore",
    "group": "Explore page",
    "order": 78
  },
  "explore.page.sec1": {
    "type": "vis",
    "label": "Show section “explore-hero”",
    "page": "explore",
    "group": "Explore page",
    "order": 80,
    "sectionText": "DISCOVER YOUR NEXT ESCAPE"
  },
  "explore.page.img1": {
    "type": "img",
    "label": "Image: Beautiful mountain travel destination",
    "page": "explore",
    "group": "Explore page",
    "order": 81
  },
  "explore.page.alt1": {
    "type": "alt",
    "label": "Beautiful mountain travel destination",
    "page": "explore",
    "group": "Explore page",
    "order": 82
  },
  "explore.page.text1": {
    "type": "text",
    "label": "DISCOVER YOUR NEXT ESCAPE",
    "page": "explore",
    "group": "Explore page",
    "order": 83
  },
  "explore.page.text2": {
    "type": "text",
    "label": "Go somewhere",
    "page": "explore",
    "group": "Explore page",
    "order": 84
  },
  "explore.page.text3": {
    "type": "text",
    "label": "worth remembering.",
    "page": "explore",
    "group": "Explore page",
    "order": 85
  },
  "explore.page.text4": {
    "type": "text",
    "label": "Beautiful places, unforgettable experiences and…",
    "page": "explore",
    "group": "Explore page",
    "order": 86
  },
  "explore.page.ph1": {
    "type": "ph",
    "label": "Search a destination, place or experience...",
    "page": "explore",
    "group": "Explore page",
    "order": 87
  },
  "explore.page.text5": {
    "type": "text",
    "label": "Explore",
    "page": "explore",
    "group": "Explore page",
    "order": 88
  },
  "explore.page.text6": {
    "type": "text",
    "label": "✦ Curated destinations",
    "page": "explore",
    "group": "Explore page",
    "order": 89
  },
  "explore.page.text7": {
    "type": "text",
    "label": "✦ Local experiences",
    "page": "explore",
    "group": "Explore page",
    "order": 90
  },
  "explore.page.text8": {
    "type": "text",
    "label": "✦ Smart trip planning",
    "page": "explore",
    "group": "Explore page",
    "order": 91
  },
  "explore.page.sec2": {
    "type": "vis",
    "label": "Show section “trending-section”",
    "page": "explore",
    "group": "Explore page",
    "order": 92,
    "sectionText": "TRENDING NOW"
  },
  "explore.page.text9": {
    "type": "text",
    "label": "TRENDING NOW",
    "page": "explore",
    "group": "Explore page",
    "order": 93
  },
  "explore.page.text10": {
    "type": "text",
    "label": "Places people are dreaming about.",
    "page": "explore",
    "group": "Explore page",
    "order": 94
  },
  "explore.page.link1": {
    "type": "link",
    "label": "Link of “View all destinations” → /explore",
    "page": "explore",
    "group": "Explore page",
    "order": 95
  },
  "explore.page.text11": {
    "type": "text",
    "label": "View all destinations",
    "page": "explore",
    "group": "Explore page",
    "order": 96
  },
  "explore.page.sec3": {
    "type": "vis",
    "label": "Show section “discover-section”",
    "page": "explore",
    "group": "Explore page",
    "order": 97,
    "sectionText": "CURATED FOR YOU"
  },
  "explore.page.text12": {
    "type": "text",
    "label": "CURATED FOR YOU",
    "page": "explore",
    "group": "Explore page",
    "order": 98
  },
  "explore.page.text13": {
    "type": "text",
    "label": "Find your next favourite place.",
    "page": "explore",
    "group": "Explore page",
    "order": 99
  },
  "explore.page.text14": {
    "type": "text",
    "label": "STARTING FROM",
    "page": "explore",
    "group": "Explore page",
    "order": 100
  },
  "explore.page.text15": {
    "type": "text",
    "label": "View details",
    "page": "explore",
    "group": "Explore page",
    "order": 101
  },
  "explore.page.text16": {
    "type": "text",
    "label": "No destinations found",
    "page": "explore",
    "group": "Explore page",
    "order": 102
  },
  "explore.page.text17": {
    "type": "text",
    "label": "Try another destination or category.",
    "page": "explore",
    "group": "Explore page",
    "order": 103
  },
  "explore.page.text18": {
    "type": "text",
    "label": "Reset search",
    "page": "explore",
    "group": "Explore page",
    "order": 104
  }

};
