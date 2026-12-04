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
  "home.stays.stays": [
    {
      "id": "01",
      "name": "The Palm House",
      "destinationId": "goa",
      "type": "Beach Resort",
      "price": "₹4,800",
      "rating": "4.8",
      "image": "/hotelgoa.jpg"
    },
    {
      "id": "02",
      "name": "Mountain Nest",
      "destinationId": "manali",
      "type": "Mountain Stay",
      "price": "₹3,600",
      "rating": "4.7",
      "image": "/hotelmanali.jpg"
    },
    {
      "id": "03",
      "name": "The Pink Courtyard",
      "destinationId": "jaipur",
      "type": "Heritage Hotel",
      "price": "₹4,200",
      "rating": "4.9",
      "image": "/hoteljaipur.jpg"
    }
  ],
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
