// The editable text, images and lists of the Home page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "home.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const homeContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const HomeContent = mongoose.model("HomeContent", homeContentSchema);

export default HomeContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Home page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultHomeContent = {
  "home.hero.sec1": true,
  "home.hero.img1": "/trip2.mp4",
  "home.hero.mobileBanner": "",
  "home.hero.text1": "YOUR PERSONAL TRAVEL PLANNER",
  "home.hero.text2": "Go somewhere",
  "home.hero.text3": "extraordinary.",
  "home.hero.text4": "Tell us where you want to go. We'll build the journey around you.",
  "home.hero.text5": "DESTINATION",
  "home.hero.text6": "Where do you want to go?",
  "home.hero.link1": "/explore",
  "home.hero.text7": "Explore",
  "home.hero.img2": "/trip1-small.mp4",
  "home.hero.text8": "✦ NEXT DESTINATION",
  "home.hero.text9": "Discover somewhere new",
  "home.mood.moods": [
    {
      "id": 1,
      "icon": "FiSun",
      "title": "Beach Escape",
      "text": "Slow mornings & blue horizons",
      "className": "mood-beach",
      "destinationId": "goa"
    },
    {
      "id": 2,
      "icon": "FiWind",
      "title": "Mountain Retreat",
      "text": "Fresh air & quiet places",
      "className": "mood-mountain",
      "destinationId": "manali"
    },
    {
      "id": 3,
      "icon": "FiMap",
      "title": "City Energy",
      "text": "Culture, food & nightlife",
      "className": "mood-city",
      "destinationId": "mumbai"
    },
    {
      "id": 4,
      "icon": "FiCompass",
      "title": "Nature Reset",
      "text": "Disconnect & recharge",
      "className": "mood-nature",
      "destinationId": "kerala"
    },
    {
      "id": 5,
      "icon": "FiHeart",
      "title": "Romantic Escape",
      "text": "Made for two",
      "className": "mood-romantic",
      "destinationId": "udaipur"
    },
    {
      "id": 6,
      "icon": "FiZap",
      "title": "Adventure Mode",
      "text": "For the thrill seekers",
      "className": "mood-adventure",
      "destinationId": "rishikesh"
    }
  ],
  "home.mood.sec1": true,
  "home.mood.text1": "✦ TRAVEL BY MOOD",
  "home.mood.text2": "How do you want",
  "home.mood.text3": "to feel?",
  "home.popular.destinations": [
    "goa",
    "manali",
    "jaipur",
    "kerala",
    "rishikesh",
    "udaipur"
  ],
  "home.popular.link1": "/explore",
  "home.popular.sec1": true,
  "home.popular.text1": "POPULAR DESTINATIONS",
  "home.popular.text2": "Places worth",
  "home.popular.text3": "going to.",
  "home.popular.text4": "Explore",
  "home.tape.destinations": [
    "goa",
    "manali",
    "jaipur",
    "kerala",
    "rishikesh",
    "udaipur",
    "ladakh",
    "andaman"
  ],
  "home.tape.sec1": true,
  "home.tape.text1": "THE TRAVEL TAPE",
  "home.tape.text2": "Some places",
  "home.tape.text3": "stay with you.",
  "home.tape.text4": "A collection of places,",
  "home.tape.text5": "routes & little detours.",
  "home.tape.text6": "DESTINATIONS",
  "home.tape.text7": "CURRENT FRAME",
  "home.tape.text8": "Discover",
  "home.tape.text9": "FRAME",
  "home.tape.text10": "JOURNAL",
  "home.tape.text11": "TRIPPER",
  "home.tape.text13": "KEEP EXPLORING →",
  "home.detours.detours": [
    {
      "id": "01",
      "destinationId": "goa",
      "title": "A tiny café by the sea",
      "type": "COFFEE STOP",
      "distance": "12 min detour",
      "description": "Cold coffee, salty air and a table you won't want to leave.",
      "image": "/goa.jpg",
      "icon": "FiCoffee",
      "position": "detour-one"
    },
    {
      "id": "02",
      "destinationId": "manali",
      "title": "The road above the clouds",
      "type": "SCENIC STOP",
      "distance": "18 min detour",
      "description": "Take the slower road. The view at the end is worth it.",
      "image": "/manali.jpg",
      "icon": "FiCamera",
      "position": "detour-two"
    },
    {
      "id": "03",
      "destinationId": "jaipur",
      "title": "A market after sunset",
      "type": "LOCAL FIND",
      "distance": "8 min detour",
      "description": "Colourful streets, handmade treasures and stories everywhere.",
      "image": "/jaipur.jpg",
      "icon": "FiMusic",
      "position": "detour-three"
    },
    {
      "id": "04",
      "destinationId": "kerala",
      "title": "A quiet corner of green",
      "type": "HIDDEN PLACE",
      "distance": "20 min detour",
      "description": "Leave the busy road behind and find a little more silence.",
      "image": "/kerala.jpg",
      "icon": "FiHeart",
      "position": "detour-four"
    }
  ],
  "home.detours.sec1": true,
  "home.detours.text1": "LITTLE DETOURS",
  "home.detours.text2": "The best part",
  "home.detours.text3": "wasn't on the map.",
  "home.detours.text4": "START",
  "home.detours.text5": "KEEP GOING",
  "home.detours.text6": "WORTH THE",
  "home.detours.text7": "DETOUR",
  "home.detours.text8": "CURRENT DETOUR",
  "home.stays.sec1": true,
  "home.stays.text1": "PLACES TO STAY",
  "home.stays.text2": "Sleep somewhere",
  "home.stays.text3": "worth remembering.",
  "home.stays.text4": "FROM",
  "home.stays.text5": "/ night",
  "home.stays.text6": "FROM",
  "home.stays.text7": "/ night",
  "home.stays.text8": "HANDPICKED STAYS",
  "home.stays.text9": "120+ PLACES",
  "home.stays.text10": "INDIA / 2026",
  "home.stays.text11": "Stay a little longer.",
  "home.stays.text12": "Every stay, by destination",
  "home.stays.text13": "{stays} across {destinations}",
  "home.stays.text14": "Search stays…",
  "home.stays.text15": "All destinations",
  "home.notes.notes": [
    {
      "id": "01",
      "destinationId": "goa",
      "date": "08 JUN 2026",
      "title": "Go before the beach wakes up.",
      "text": "The quietest part of Goa isn't hidden. It's simply early. Catch the first light, walk slowly and let the morning stay yours.",
      "author": "Maya",
      "trip": "4 DAY ESCAPE",
      "image": "/goa.jpg"
    },
    {
      "id": "02",
      "destinationId": "manali",
      "date": "21 MAY 2026",
      "title": "Take the road less rushed.",
      "text": "Skip the usual route once. The old mountain roads lead to little cafés, pine forests and views you'll remember longer.",
      "author": "Arjun",
      "trip": "5 DAY RETREAT",
      "image": "/manali.jpg"
    },
    {
      "id": "03",
      "destinationId": "jaipur",
      "date": "14 APR 2026",
      "title": "Don't rush the old city.",
      "text": "The best Jaipur moments happen between the landmarks. Stop for chai, wander the blue doors and follow the sounds.",
      "author": "Riya",
      "trip": "3 DAY CITY BREAK",
      "image": "/jaipur.jpg"
    }
  ],
  "home.notes.sec1": true,
  "home.notes.text1": "TRIPPER JOURNAL",
  "home.notes.text2": "Notes from",
  "home.notes.text3": "the road.",
  "home.notes.text4": "TRAVEL",
  "home.notes.text5": "NOTES",
  "home.notes.text6": "2 MIN",
  "home.notes.text7": "Real places. Small discoveries. Stories worth carrying home.",
  "home.before.beforeItems": [
    {
      "number": "01",
      "icon": "FiBriefcase",
      "tag": "PACK LIGHT",
      "title": "Pack Smart",
      "text": "Carry only what you need and leave some room for new memories.",
      "points": [
        "Travel essentials",
        "Comfortable outfits",
        "Small day bag"
      ]
    },
    {
      "number": "02",
      "icon": "FiFileText",
      "tag": "TRAVEL READY",
      "title": "Keep Documents Ready",
      "text": "Keep your passport, tickets and important travel documents organised.",
      "points": [
        "Passport & ID",
        "Tickets & bookings",
        "Travel insurance"
      ]
    },
    {
      "number": "03",
      "icon": "FiMapPin",
      "tag": "KNOW YOUR PLACE",
      "title": "Save Important Places",
      "text": "Mark the places you want to visit before your journey begins.",
      "points": [
        "Local attractions",
        "Restaurants & cafes",
        "Emergency locations"
      ]
    },
    {
      "number": "04",
      "icon": "FiHeart",
      "tag": "ENJOY THE JOURNEY",
      "title": "Leave Room for Wonder",
      "text": "The best travel moments are often the ones you never planned.",
      "points": [
        "Explore freely",
        "Meet new people",
        "Make memories"
      ]
    }
  ],
  "home.before.sec1": true,
  "home.before.text1": "BEFORE YOU GO",
  "home.before.text2": "A little preparation.",
  "home.before.text3": "A lot more freedom.",
  "home.before.text4": "Everything you need to know before you start your journey. Prepare less, travel better and enjoy every moment."
};

// Admin editor field definitions for this page.
export const homeContentMeta = {
  "home.hero.sec1": {
    "type": "vis",
    "label": "Show section “trip-hero”",
    "page": "home",
    "group": "Hero banner",
    "order": 0,
    "sectionText": "YOUR PERSONAL TRAVEL PLANNER"
  },
  "home.hero.img1": {
    "type": "img",
    "label": "Video (trip-bg-video)",
    "page": "home",
    "group": "Hero banner",
    "order": 1
  },
  "home.hero.mobileBanner": {
    "type": "img",
    "label": "Mobile banner (optional image or video, leave blank to use the main banner)",
    "page": "home",
    "group": "Hero banner",
    "order": 1.5
  },
  "home.hero.text1": {
    "type": "text",
    "label": "YOUR PERSONAL TRAVEL PLANNER",
    "page": "home",
    "group": "Hero banner",
    "order": 2
  },
  "home.hero.text2": {
    "type": "text",
    "label": "Go somewhere",
    "page": "home",
    "group": "Hero banner",
    "order": 3
  },
  "home.hero.text3": {
    "type": "text",
    "label": "extraordinary.",
    "page": "home",
    "group": "Hero banner",
    "order": 4
  },
  "home.hero.text4": {
    "type": "text",
    "label": "Tell us where you want to go. We'll build the j…",
    "page": "home",
    "group": "Hero banner",
    "order": 5
  },
  "home.hero.text5": {
    "type": "text",
    "label": "DESTINATION",
    "page": "home",
    "group": "Hero banner",
    "order": 6
  },
  "home.hero.text6": {
    "type": "text",
    "label": "Where do you want to go?",
    "page": "home",
    "group": "Hero banner",
    "order": 7
  },
  "home.hero.link1": {
    "type": "link",
    "label": "Button link → /explore",
    "page": "home",
    "group": "Hero banner",
    "order": 8
  },
  "home.hero.text7": {
    "type": "text",
    "label": "Explore",
    "page": "home",
    "group": "Hero banner",
    "order": 9
  },
  "home.hero.img2": {
    "type": "img",
    "label": "Video ()",
    "page": "home",
    "group": "Hero banner",
    "order": 10
  },
  "home.hero.text8": {
    "type": "text",
    "label": "✦ NEXT DESTINATION",
    "page": "home",
    "group": "Hero banner",
    "order": 11
  },
  "home.hero.text9": {
    "type": "text",
    "label": "Discover somewhere new",
    "page": "home",
    "group": "Hero banner",
    "order": 12
  },
  "home.mood.moods": {
    "type": "list",
    "label": "moods",
    "page": "home",
    "group": "Travel Mood",
    "order": 13,
    "hint": ""
  },
  "home.mood.sec1": {
    "type": "vis",
    "label": "Show section “travel-mood”",
    "page": "home",
    "group": "Travel Mood",
    "order": 14,
    "sectionText": "✦ TRAVEL BY MOOD"
  },
  "home.mood.text1": {
    "type": "text",
    "label": "✦ TRAVEL BY MOOD",
    "page": "home",
    "group": "Travel Mood",
    "order": 15
  },
  "home.mood.text2": {
    "type": "text",
    "label": "How do you want",
    "page": "home",
    "group": "Travel Mood",
    "order": 16
  },
  "home.mood.text3": {
    "type": "text",
    "label": "to feel?",
    "page": "home",
    "group": "Travel Mood",
    "order": 17
  },
  "home.popular.destinations": {
    "type": "destpicks",
    "label": "Destinations",
    "page": "home",
    "group": "Popular Destinations",
    "order": 18
  },
  "home.popular.link1": {
    "type": "link",
    "label": "Button link → /explore",
    "page": "home",
    "group": "Popular Destinations",
    "order": 19
  },
  "home.popular.sec1": {
    "type": "vis",
    "label": "Show section “popular-destinations”",
    "page": "home",
    "group": "Popular Destinations",
    "order": 20,
    "sectionText": "POPULAR DESTINATIONS"
  },
  "home.popular.text1": {
    "type": "text",
    "label": "POPULAR DESTINATIONS",
    "page": "home",
    "group": "Popular Destinations",
    "order": 21
  },
  "home.popular.text2": {
    "type": "text",
    "label": "Places worth",
    "page": "home",
    "group": "Popular Destinations",
    "order": 22
  },
  "home.popular.text3": {
    "type": "text",
    "label": "going to.",
    "page": "home",
    "group": "Popular Destinations",
    "order": 23
  },
  "home.popular.text4": {
    "type": "text",
    "label": "Explore",
    "page": "home",
    "group": "Popular Destinations",
    "order": 24
  },
  "home.tape.destinations": {
    "type": "destpicks",
    "label": "Destinations shown in this section (maximum 10)",
    "page": "home",
    "group": "Travel Tape",
    "order": 25.5
  },
  "home.tape.sec1": {
    "type": "vis",
    "label": "Show section “travel-tape”",
    "page": "home",
    "group": "Travel Tape",
    "order": 26,
    "sectionText": "THE TRAVEL TAPE"
  },
  "home.tape.text1": {
    "type": "text",
    "label": "THE TRAVEL TAPE",
    "page": "home",
    "group": "Travel Tape",
    "order": 27
  },
  "home.tape.text2": {
    "type": "text",
    "label": "Some places",
    "page": "home",
    "group": "Travel Tape",
    "order": 28
  },
  "home.tape.text3": {
    "type": "text",
    "label": "stay with you.",
    "page": "home",
    "group": "Travel Tape",
    "order": 29
  },
  "home.tape.text4": {
    "type": "text",
    "label": "A collection of places,",
    "page": "home",
    "group": "Travel Tape",
    "order": 30
  },
  "home.tape.text5": {
    "type": "text",
    "label": "routes & little detours.",
    "page": "home",
    "group": "Travel Tape",
    "order": 31
  },
  "home.tape.text6": {
    "type": "text",
    "label": "DESTINATIONS",
    "page": "home",
    "group": "Travel Tape",
    "order": 32
  },
  "home.tape.text7": {
    "type": "text",
    "label": "CURRENT FRAME",
    "page": "home",
    "group": "Travel Tape",
    "order": 33
  },
  "home.tape.text8": {
    "type": "text",
    "label": "Discover",
    "page": "home",
    "group": "Travel Tape",
    "order": 34
  },
  "home.tape.text9": {
    "type": "text",
    "label": "FRAME",
    "page": "home",
    "group": "Travel Tape",
    "order": 35
  },
  "home.tape.text10": {
    "type": "text",
    "label": "JOURNAL",
    "page": "home",
    "group": "Travel Tape",
    "order": 36
  },
  "home.tape.text11": {
    "type": "text",
    "label": "TRIPPER",
    "page": "home",
    "group": "Travel Tape",
    "order": 37
  },
  "home.tape.text13": {
    "type": "text",
    "label": "KEEP EXPLORING →",
    "page": "home",
    "group": "Travel Tape",
    "order": 39
  },
  "home.detours.detours": {
    "type": "list",
    "label": "detours",
    "page": "home",
    "group": "Little Detours",
    "order": 40,
    "hint": ""
  },
  "home.detours.sec1": {
    "type": "vis",
    "label": "Show section “little-detours”",
    "page": "home",
    "group": "Little Detours",
    "order": 41,
    "sectionText": "LITTLE DETOURS"
  },
  "home.detours.text1": {
    "type": "text",
    "label": "LITTLE DETOURS",
    "page": "home",
    "group": "Little Detours",
    "order": 42
  },
  "home.detours.text2": {
    "type": "text",
    "label": "The best part",
    "page": "home",
    "group": "Little Detours",
    "order": 43
  },
  "home.detours.text3": {
    "type": "text",
    "label": "wasn't on the map.",
    "page": "home",
    "group": "Little Detours",
    "order": 44
  },
  "home.detours.text4": {
    "type": "text",
    "label": "START",
    "page": "home",
    "group": "Little Detours",
    "order": 45
  },
  "home.detours.text5": {
    "type": "text",
    "label": "KEEP GOING",
    "page": "home",
    "group": "Little Detours",
    "order": 46
  },
  "home.detours.text6": {
    "type": "text",
    "label": "WORTH THE",
    "page": "home",
    "group": "Little Detours",
    "order": 47
  },
  "home.detours.text7": {
    "type": "text",
    "label": "DETOUR",
    "page": "home",
    "group": "Little Detours",
    "order": 48
  },
  "home.detours.text8": {
    "type": "text",
    "label": "CURRENT DETOUR",
    "page": "home",
    "group": "Little Detours",
    "order": 49
  },
  "home.stays.sec1": {
    "type": "vis",
    "label": "Show section “stay-section”",
    "page": "home",
    "group": "Stay Highlights",
    "order": 51,
    "sectionText": "PLACES TO STAY"
  },
  "home.stays.text1": {
    "type": "text",
    "label": "PLACES TO STAY",
    "page": "home",
    "group": "Stay Highlights",
    "order": 52
  },
  "home.stays.text2": {
    "type": "text",
    "label": "Sleep somewhere",
    "page": "home",
    "group": "Stay Highlights",
    "order": 53
  },
  "home.stays.text3": {
    "type": "text",
    "label": "worth remembering.",
    "page": "home",
    "group": "Stay Highlights",
    "order": 54
  },
  "home.stays.text4": {
    "type": "text",
    "label": "FROM",
    "page": "home",
    "group": "Stay Highlights",
    "order": 55
  },
  "home.stays.text5": {
    "type": "text",
    "label": "/ night",
    "page": "home",
    "group": "Stay Highlights",
    "order": 56
  },
  "home.stays.text6": {
    "type": "text",
    "label": "FROM",
    "page": "home",
    "group": "Stay Highlights",
    "order": 57
  },
  "home.stays.text7": {
    "type": "text",
    "label": "/ night",
    "page": "home",
    "group": "Stay Highlights",
    "order": 58
  },
  "home.stays.text8": {
    "type": "text",
    "label": "HANDPICKED STAYS",
    "page": "home",
    "group": "Stay Highlights",
    "order": 59
  },
  "home.stays.text9": {
    "type": "text",
    "label": "120+ PLACES",
    "page": "home",
    "group": "Stay Highlights",
    "order": 60
  },
  "home.stays.text10": {
    "type": "text",
    "label": "INDIA / 2026",
    "page": "home",
    "group": "Stay Highlights",
    "order": 61
  },
  "home.stays.text11": {
    "type": "text",
    "label": "Stay a little longer.",
    "page": "home",
    "group": "Stay Highlights",
    "order": 62
  },
  "home.stays.text12": {
    "type": "text",
    "label": "Every stay, by destination",
    "page": "home",
    "group": "Stay Highlights",
    "order": 62.1,
    "hint": "Popup heading (first line of the “See all stays” popup)"
  },
  "home.stays.text13": {
    "type": "text",
    "label": "{stays} across {destinations}",
    "page": "home",
    "group": "Stay Highlights",
    "order": 62.2,
    "hint": "Popup sub-line (second line). {stays} becomes “30 stays” and {destinations} becomes “5 destinations”."
  },
  "home.stays.text14": {
    "type": "text",
    "label": "Search stays…",
    "page": "home",
    "group": "Stay Highlights",
    "order": 62.3,
    "hint": "Placeholder of the popup search bar"
  },
  "home.stays.text15": {
    "type": "text",
    "label": "All destinations",
    "page": "home",
    "group": "Stay Highlights",
    "order": 62.4,
    "hint": "First option of the popup destination dropdown"
  },
  "home.notes.notes": {
    "type": "list",
    "label": "notes",
    "page": "home",
    "group": "Travel Notes",
    "order": 63,
    "hint": ""
  },
  "home.notes.sec1": {
    "type": "vis",
    "label": "Show section “travel-notes”",
    "page": "home",
    "group": "Travel Notes",
    "order": 64,
    "sectionText": "TRIPPER JOURNAL"
  },
  "home.notes.text1": {
    "type": "text",
    "label": "TRIPPER JOURNAL",
    "page": "home",
    "group": "Travel Notes",
    "order": 65
  },
  "home.notes.text2": {
    "type": "text",
    "label": "Notes from",
    "page": "home",
    "group": "Travel Notes",
    "order": 66
  },
  "home.notes.text3": {
    "type": "text",
    "label": "the road.",
    "page": "home",
    "group": "Travel Notes",
    "order": 67
  },
  "home.notes.text4": {
    "type": "text",
    "label": "TRAVEL",
    "page": "home",
    "group": "Travel Notes",
    "order": 68
  },
  "home.notes.text5": {
    "type": "text",
    "label": "NOTES",
    "page": "home",
    "group": "Travel Notes",
    "order": 69
  },
  "home.notes.text6": {
    "type": "text",
    "label": "2 MIN",
    "page": "home",
    "group": "Travel Notes",
    "order": 70
  },
  "home.notes.text7": {
    "type": "text",
    "label": "Real places. Small discoveries. Stories worth c…",
    "page": "home",
    "group": "Travel Notes",
    "order": 71
  },
  "home.before.beforeItems": {
    "type": "list",
    "label": "beforeItems",
    "page": "home",
    "group": "Before You Go",
    "order": 72,
    "hint": ""
  },
  "home.before.sec1": {
    "type": "vis",
    "label": "Show section “before-go”",
    "page": "home",
    "group": "Before You Go",
    "order": 73,
    "sectionText": "BEFORE YOU GO"
  },
  "home.before.text1": {
    "type": "text",
    "label": "BEFORE YOU GO",
    "page": "home",
    "group": "Before You Go",
    "order": 74
  },
  "home.before.text2": {
    "type": "text",
    "label": "A little preparation.",
    "page": "home",
    "group": "Before You Go",
    "order": 75
  },
  "home.before.text3": {
    "type": "text",
    "label": "A lot more freedom.",
    "page": "home",
    "group": "Before You Go",
    "order": 76
  },
  "home.before.text4": {
    "type": "text",
    "label": "Everything you need to know before you start yo…",
    "page": "home",
    "group": "Before You Go",
    "order": 77
  }

};
