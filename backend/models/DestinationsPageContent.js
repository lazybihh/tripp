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

// Admin editor field definitions for this page.
export const destinationsPageContentMeta = {
  "destinations.page.sec1": {
    "type": "vis",
    "label": "Show section “atlas-intro”",
    "page": "destinations",
    "group": "Destinations page",
    "order": 106,
    "sectionText": "AI TRIP / DESTINATIONS"
  },
  "destinations.page.text1": {
    "type": "text",
    "label": "AI TRIP / DESTINATIONS",
    "page": "destinations",
    "group": "Destinations page",
    "order": 107
  },
  "destinations.page.text2": {
    "type": "text",
    "label": "The world",
    "page": "destinations",
    "group": "Destinations page",
    "order": 108
  },
  "destinations.page.text3": {
    "type": "text",
    "label": "is",
    "page": "destinations",
    "group": "Destinations page",
    "order": 109
  },
  "destinations.page.text4": {
    "type": "text",
    "label": "waiting.",
    "page": "destinations",
    "group": "Destinations page",
    "order": 110
  },
  "destinations.page.text5": {
    "type": "text",
    "label": "A collection of places worth leaving home for. …",
    "page": "destinations",
    "group": "Destinations page",
    "order": 111
  },
  "destinations.page.ph1": {
    "type": "ph",
    "label": "Find a destination...",
    "page": "destinations",
    "group": "Destinations page",
    "order": 112
  },
  "destinations.page.sec2": {
    "type": "vis",
    "label": "Show section “atlas-selector”",
    "page": "destinations",
    "group": "Destinations page",
    "order": 113,
    "sectionText": "DESTINATION INDEX"
  },
  "destinations.page.text6": {
    "type": "text",
    "label": "DESTINATION INDEX",
    "page": "destinations",
    "group": "Destinations page",
    "order": 114
  },
  "destinations.page.sec3": {
    "type": "vis",
    "label": "Show section “atlas-feature”",
    "page": "destinations",
    "group": "Destinations page",
    "order": 115,
    "sectionText": "STARTING FROM"
  },
  "destinations.page.text7": {
    "type": "text",
    "label": "STARTING FROM",
    "page": "destinations",
    "group": "Destinations page",
    "order": 116
  },
  "destinations.page.text8": {
    "type": "text",
    "label": "Discover place",
    "page": "destinations",
    "group": "Destinations page",
    "order": 117
  },
  "destinations.page.sec4": {
    "type": "vis",
    "label": "Show section “atlas-all”",
    "page": "destinations",
    "group": "Destinations page",
    "order": 118,
    "sectionText": "THE COLLECTION"
  },
  "destinations.page.text9": {
    "type": "text",
    "label": "THE COLLECTION",
    "page": "destinations",
    "group": "Destinations page",
    "order": 119
  },
  "destinations.page.text10": {
    "type": "text",
    "label": "More places, more stories.",
    "page": "destinations",
    "group": "Destinations page",
    "order": 120
  },
  "destinations.page.text11": {
    "type": "text",
    "label": "Eight different moods. Eight different ways to …",
    "page": "destinations",
    "group": "Destinations page",
    "order": 121
  },
  "destinations.page.text12": {
    "type": "text",
    "label": "Explore",
    "page": "destinations",
    "group": "Destinations page",
    "order": 122
  }

};
