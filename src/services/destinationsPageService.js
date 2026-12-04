import { createPageService } from "./storage";

const defaults = {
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
  "destinations.page.text12": "Explore",
};

const pageDefaults = defaults;
// Page content lives in the matching backend model.
export { pageDefaults };
export default createPageService({ endpoint: "/destinations/page", defaults, storageKey: "page:destinations" });
