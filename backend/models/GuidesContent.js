// The editable text, images and lists of the Guides page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "guides.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const guidesContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const GuidesContent = mongoose.model("GuidesContent", guidesContentSchema);

export default GuidesContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Guides page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultGuidesContent = {
  "guides.page.guides": [
    {
      "id": 1,
      "title": "The Ultimate Goa Guide",
      "location": "Goa, India",
      "category": "Beach",
      "time": "8 min read",
      "image": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1400&q=90",
      "description": "Discover beautiful beaches, hidden cafés, sunset spots and unforgettable experiences in Goa.",
      "tag": "Popular"
    },
    {
      "id": 2,
      "title": "A Slow Weekend in Manali",
      "location": "Himachal Pradesh",
      "category": "Mountains",
      "time": "6 min read",
      "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=90",
      "description": "A peaceful mountain escape filled with scenic views, cosy stays and places worth exploring.",
      "tag": "Editor's Pick"
    },
    {
      "id": 3,
      "title": "Jaipur Beyond the Palaces",
      "location": "Rajasthan, India",
      "category": "Heritage",
      "time": "7 min read",
      "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1400&q=90",
      "description": "Explore royal architecture, colourful markets, local food and the hidden charm of Jaipur.",
      "tag": "Culture"
    },
    {
      "id": 4,
      "title": "Kerala: God's Own Escape",
      "location": "Kerala, India",
      "category": "Nature",
      "time": "9 min read",
      "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=90",
      "description": "From peaceful backwaters to lush hills, experience the slower and greener side of Kerala.",
      "tag": "Nature"
    },
    {
      "id": 5,
      "title": "Adventure in Rishikesh",
      "location": "Uttarakhand, India",
      "category": "Adventure",
      "time": "6 min read",
      "image": "https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1400&q=90",
      "description": "Rafting, riverside cafés, mountain views and thrilling experiences for adventure lovers.",
      "tag": "Adventure"
    },
    {
      "id": 6,
      "title": "A Royal Escape to Udaipur",
      "location": "Rajasthan, India",
      "category": "Romantic",
      "time": "7 min read",
      "image": "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1400&q=90",
      "description": "Spend slow evenings by the lake and discover the romantic beauty of India's royal city.",
      "tag": "Romantic"
    }
  ],
  "guides.page.categories": [
    "All",
    "Beach",
    "Mountains",
    "Heritage",
    "Nature",
    "Adventure",
    "Romantic"
  ],
  "guides.page.sec1": true,
  "guides.page.text1": "TRAVEL GUIDES",
  "guides.page.text2": "Go beyond",
  "guides.page.text3": "the",
  "guides.page.text4": "guidebook.",
  "guides.page.text5": "Stories, local tips and thoughtful recommendations to help you experience every destination a little differently.",
  "guides.page.link1": "#all-guides",
  "guides.page.text6": "Explore Guides",
  "guides.page.link2": "/create-trip",
  "guides.page.text7": "Plan a Trip",
  "guides.page.img1": "https://images.unsplash.com/photo-1527631746610-bca00a040d60?auto=format&fit=crop&w=1500&q=90",
  "guides.page.alt1": "Travellers exploring a destination",
  "guides.page.text8": "Travel curious?",
  "guides.page.text9": "Start exploring somewhere new.",
  "guides.page.sec2": true,
  "guides.page.text10": "GUIDES",
  "guides.page.text11": "Inspiration for",
  "guides.page.text12": "your",
  "guides.page.text13": "next escape.",
  "guides.page.text14": "Whether you're planning a weekend getaway or a long adventure, discover ideas that make travel feel easier and more meaningful.",
  "guides.page.sec3": true,
  "guides.page.text15": "FEATURED GUIDE",
  "guides.page.link3": "/explore",
  "guides.page.text16": "Read Guide",
  "guides.page.sec4": true,
  "guides.page.text17": "THE GUIDE LIBRARY",
  "guides.page.text18": "Find your",
  "guides.page.text19": "next story.",
  "guides.page.ph1": "Search guides...",
  "guides.page.text20": "Clear",
  "guides.page.link4": "/explore",
  "guides.page.text21": "Read Guide",
  "guides.page.text22": "No guides found",
  "guides.page.text23": "Try another search or choose a different category.",
  "guides.page.text24": "Show All Guides",
  "guides.page.sec5": true,
  "guides.page.img2": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=90",
  "guides.page.alt2": "Travel road",
  "guides.page.text25": "TRAVEL TIP",
  "guides.page.text26": "Leave a little",
  "guides.page.text27": "room for the",
  "guides.page.text28": "unexpected.",
  "guides.page.text29": "The best travel memories aren't always the ones you planned. Leave space in your itinerary to wander, discover and simply enjoy the moment.",
  "guides.page.link5": "/create-trip",
  "guides.page.text30": "Create Flexible Trip",
  "guides.page.sec6": true,
  "guides.page.text31": "YOUR NEXT ADVENTURE",
  "guides.page.text32": "Read it.",
  "guides.page.text33": "Dream it.",
  "guides.page.text34": "Live it.",
  "guides.page.text35": "Found somewhere you love? Turn your inspiration into an actual journey.",
  "guides.page.link6": "/create-trip",
  "guides.page.text36": "Start Planning"
};
