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

// Admin editor field definitions for this page.
export const guidesContentMeta = {
  "guides.page.guides": {
    "type": "list",
    "label": "guides",
    "page": "guides",
    "group": "Guides page",
    "order": 412,
    "hint": ""
  },
  "guides.page.categories": {
    "type": "list",
    "label": "categories",
    "page": "guides",
    "group": "Guides page",
    "order": 413,
    "hint": "Category names must match the 'category' used in the guide cards."
  },
  "guides.page.sec1": {
    "type": "vis",
    "label": "Show section “guides-hero”",
    "page": "guides",
    "group": "Guides page",
    "order": 414,
    "sectionText": "TRAVEL GUIDES"
  },
  "guides.page.text1": {
    "type": "text",
    "label": "TRAVEL GUIDES",
    "page": "guides",
    "group": "Guides page",
    "order": 415
  },
  "guides.page.text2": {
    "type": "text",
    "label": "Go beyond",
    "page": "guides",
    "group": "Guides page",
    "order": 416
  },
  "guides.page.text3": {
    "type": "text",
    "label": "the",
    "page": "guides",
    "group": "Guides page",
    "order": 417
  },
  "guides.page.text4": {
    "type": "text",
    "label": "guidebook.",
    "page": "guides",
    "group": "Guides page",
    "order": 418
  },
  "guides.page.text5": {
    "type": "text",
    "label": "Stories, local tips and thoughtful recommendati…",
    "page": "guides",
    "group": "Guides page",
    "order": 419
  },
  "guides.page.link1": {
    "type": "link",
    "label": "Link of “Explore Guides” → #all-guides",
    "page": "guides",
    "group": "Guides page",
    "order": 420
  },
  "guides.page.text6": {
    "type": "text",
    "label": "Explore Guides",
    "page": "guides",
    "group": "Guides page",
    "order": 421
  },
  "guides.page.link2": {
    "type": "link",
    "label": "Link of “Plan a Trip” → /create-trip",
    "page": "guides",
    "group": "Guides page",
    "order": 422
  },
  "guides.page.text7": {
    "type": "text",
    "label": "Plan a Trip",
    "page": "guides",
    "group": "Guides page",
    "order": 423
  },
  "guides.page.img1": {
    "type": "img",
    "label": "Image: Travellers exploring a destination",
    "page": "guides",
    "group": "Guides page",
    "order": 424
  },
  "guides.page.alt1": {
    "type": "alt",
    "label": "Travellers exploring a destination",
    "page": "guides",
    "group": "Guides page",
    "order": 425
  },
  "guides.page.text8": {
    "type": "text",
    "label": "Travel curious?",
    "page": "guides",
    "group": "Guides page",
    "order": 426
  },
  "guides.page.text9": {
    "type": "text",
    "label": "Start exploring somewhere new.",
    "page": "guides",
    "group": "Guides page",
    "order": 427
  },
  "guides.page.sec2": {
    "type": "vis",
    "label": "Show section “guides-intro”",
    "page": "guides",
    "group": "Guides page",
    "order": 428,
    "sectionText": "GUIDES"
  },
  "guides.page.text10": {
    "type": "text",
    "label": "GUIDES",
    "page": "guides",
    "group": "Guides page",
    "order": 429
  },
  "guides.page.text11": {
    "type": "text",
    "label": "Inspiration for",
    "page": "guides",
    "group": "Guides page",
    "order": 430
  },
  "guides.page.text12": {
    "type": "text",
    "label": "your",
    "page": "guides",
    "group": "Guides page",
    "order": 431
  },
  "guides.page.text13": {
    "type": "text",
    "label": "next escape.",
    "page": "guides",
    "group": "Guides page",
    "order": 432
  },
  "guides.page.text14": {
    "type": "text",
    "label": "Whether you're planning a weekend getaway or a …",
    "page": "guides",
    "group": "Guides page",
    "order": 433
  },
  "guides.page.sec3": {
    "type": "vis",
    "label": "Show section “guides-featured”",
    "page": "guides",
    "group": "Guides page",
    "order": 434,
    "sectionText": "FEATURED GUIDE"
  },
  "guides.page.text15": {
    "type": "text",
    "label": "FEATURED GUIDE",
    "page": "guides",
    "group": "Guides page",
    "order": 435
  },
  "guides.page.link3": {
    "type": "link",
    "label": "Link of “Read Guide” → /explore",
    "page": "guides",
    "group": "Guides page",
    "order": 436
  },
  "guides.page.text16": {
    "type": "text",
    "label": "Read Guide",
    "page": "guides",
    "group": "Guides page",
    "order": 437
  },
  "guides.page.sec4": {
    "type": "vis",
    "label": "Show section “guides-library”",
    "page": "guides",
    "group": "Guides page",
    "order": 438,
    "sectionText": "THE GUIDE LIBRARY"
  },
  "guides.page.text17": {
    "type": "text",
    "label": "THE GUIDE LIBRARY",
    "page": "guides",
    "group": "Guides page",
    "order": 439
  },
  "guides.page.text18": {
    "type": "text",
    "label": "Find your",
    "page": "guides",
    "group": "Guides page",
    "order": 440
  },
  "guides.page.text19": {
    "type": "text",
    "label": "next story.",
    "page": "guides",
    "group": "Guides page",
    "order": 441
  },
  "guides.page.ph1": {
    "type": "ph",
    "label": "Search guides...",
    "page": "guides",
    "group": "Guides page",
    "order": 442
  },
  "guides.page.text20": {
    "type": "text",
    "label": "Clear",
    "page": "guides",
    "group": "Guides page",
    "order": 443
  },
  "guides.page.link4": {
    "type": "link",
    "label": "Link of “Read Guide” → /explore",
    "page": "guides",
    "group": "Guides page",
    "order": 444
  },
  "guides.page.text21": {
    "type": "text",
    "label": "Read Guide",
    "page": "guides",
    "group": "Guides page",
    "order": 445
  },
  "guides.page.text22": {
    "type": "text",
    "label": "No guides found",
    "page": "guides",
    "group": "Guides page",
    "order": 446
  },
  "guides.page.text23": {
    "type": "text",
    "label": "Try another search or choose a different catego…",
    "page": "guides",
    "group": "Guides page",
    "order": 447
  },
  "guides.page.text24": {
    "type": "text",
    "label": "Show All Guides",
    "page": "guides",
    "group": "Guides page",
    "order": 448
  },
  "guides.page.sec5": {
    "type": "vis",
    "label": "Show section “guides-tip”",
    "page": "guides",
    "group": "Guides page",
    "order": 449,
    "sectionText": "TRAVEL TIP"
  },
  "guides.page.img2": {
    "type": "img",
    "label": "Image: Travel road",
    "page": "guides",
    "group": "Guides page",
    "order": 450
  },
  "guides.page.alt2": {
    "type": "alt",
    "label": "Travel road",
    "page": "guides",
    "group": "Guides page",
    "order": 451
  },
  "guides.page.text25": {
    "type": "text",
    "label": "TRAVEL TIP",
    "page": "guides",
    "group": "Guides page",
    "order": 452
  },
  "guides.page.text26": {
    "type": "text",
    "label": "Leave a little",
    "page": "guides",
    "group": "Guides page",
    "order": 453
  },
  "guides.page.text27": {
    "type": "text",
    "label": "room for the",
    "page": "guides",
    "group": "Guides page",
    "order": 454
  },
  "guides.page.text28": {
    "type": "text",
    "label": "unexpected.",
    "page": "guides",
    "group": "Guides page",
    "order": 455
  },
  "guides.page.text29": {
    "type": "text",
    "label": "The best travel memories aren't always the ones…",
    "page": "guides",
    "group": "Guides page",
    "order": 456
  },
  "guides.page.link5": {
    "type": "link",
    "label": "Link of “Create Flexible Trip” → /create-trip",
    "page": "guides",
    "group": "Guides page",
    "order": 457
  },
  "guides.page.text30": {
    "type": "text",
    "label": "Create Flexible Trip",
    "page": "guides",
    "group": "Guides page",
    "order": 458
  },
  "guides.page.sec6": {
    "type": "vis",
    "label": "Show section “guides-cta”",
    "page": "guides",
    "group": "Guides page",
    "order": 459,
    "sectionText": "YOUR NEXT ADVENTURE"
  },
  "guides.page.text31": {
    "type": "text",
    "label": "YOUR NEXT ADVENTURE",
    "page": "guides",
    "group": "Guides page",
    "order": 460
  },
  "guides.page.text32": {
    "type": "text",
    "label": "Read it.",
    "page": "guides",
    "group": "Guides page",
    "order": 461
  },
  "guides.page.text33": {
    "type": "text",
    "label": "Dream it.",
    "page": "guides",
    "group": "Guides page",
    "order": 462
  },
  "guides.page.text34": {
    "type": "text",
    "label": "Live it.",
    "page": "guides",
    "group": "Guides page",
    "order": 463
  },
  "guides.page.text35": {
    "type": "text",
    "label": "Found somewhere you love? Turn your inspiration…",
    "page": "guides",
    "group": "Guides page",
    "order": 464
  },
  "guides.page.link6": {
    "type": "link",
    "label": "Link of “Start Planning” → /create-trip",
    "page": "guides",
    "group": "Guides page",
    "order": 465
  },
  "guides.page.text36": {
    "type": "text",
    "label": "Start Planning",
    "page": "guides",
    "group": "Guides page",
    "order": 466
  }

};
