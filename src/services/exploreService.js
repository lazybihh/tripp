import { API_MODE, api } from "./api";
import { storage, createPageService } from "./storage";

const defaults = {
  "explore.page.featured": ["goa", "manali", "jaipur", "kerala", "rishikesh"],
  "explore.page.categories": ["Beach", "Mountains", "Heritage", "Nature", "Adventure", "Romantic"],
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
  "explore.page.text18": "Reset search",
};
export const pageDefaults = defaults;

const page = createPageService({
  endpoint: "/explore",
  defaults,
  storageKey: "page:explore",
  onLoad(result) { categories = Array.isArray(result?.categories) ? result.categories : categories; },
});
let categories = [];
const init = page.init.bind(page);
page.init = async () => {
  const error = await init();
  if (!API_MODE) categories = storage.getJSON("explore:categories", defaults["explore.page.categories"] || []);
  return error;
};
page.getCategories = () => categories;
page.saveCategories = async (next) => {
  if (API_MODE) {
    const result = await api("/explore/categories", { method: "PUT", body: { categories: next } });
    categories = result?.categories || next;
  } else {
    categories = next;
    storage.setJSON("explore:categories", categories);
  }
};
export default page;
