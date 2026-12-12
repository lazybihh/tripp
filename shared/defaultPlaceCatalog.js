// Curated default places for the starter destinations.
// Every destination has at most 6 places. Each place has a real image URL and at least 3 activities,
// so a traveller can always pick a place and an activity without a planner error.
// Goa keeps its own list in shared/goaSeedInventory.js (it has extra stay and transport samples).

const image = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=85`;

// Every activity carries the same fields the planner, the admin and the booking summary read:
// id, name, interest, description, image, costPerPerson and bestTimeOfDay.
const BEST_TIMES = ["Morning", "Afternoon", "Evening", "Night"];
// Spread the times over the day. Each place starts at its own time, so the activities of one place
// cover different parts of the day and the seed list looks complete.
const bestTimeIndex = (value) => Array.from(String(value))
  .reduce((sum, char) => sum + char.charCodeAt(0), 0) % BEST_TIMES.length;

const activity = (id, name, interest, costPerPerson, description, image, bestTimeOfDay) => ({
  id, name, interest, costPerPerson, description, image, bestTimeOfDay,
  pricing: starterTicketPricing(costPerPerson),
});

const place = (row) => ({
  entryCostPerPerson: 0,
  durationHours: 2,
  ...row,
  admissionPricing: starterTicketPricing(row.entryCostPerPerson),
  activities: row.activities.map(([id, name, cost, description], index) => activity(
    id, name, row.interest, cost, description, row.image,
    BEST_TIMES[(bestTimeIndex(row.id) + index) % BEST_TIMES.length]
  )),
});

const manali = [
  place({
    id: "place-solang-valley",
    name: "Solang Valley",
    interest: "Mountains",
    image: image("1626621341517-bbf3d9990a23"),
    description: "A wide mountain valley near Manali with snow points, viewpoints and cable car rides.",
    location: "Manali, Himachal Pradesh",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-solang-sightseeing", "Solang Valley Sightseeing", 0, "Walk through the valley and enjoy the mountain and glacier views."],
      ["activity-solang-cable-car", "Cable Car Ride", 600, "Ride the cable car for a higher view of the valley."],
      ["activity-solang-snow-point", "Snow Point Visit", 500, "Visit the snow area when the season allows it."],
    ],
  }),
  place({
    id: "place-jogini-waterfall",
    name: "Jogini Waterfall",
    interest: "Nature",
    image: image("1448375240586-882707db888b"),
    description: "A forest trail above Vashisht village that ends at the Jogini waterfall.",
    location: "Vashisht, Manali",
    durationHours: 2.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-jogini-trek", "Waterfall Trek", 0, "Follow the marked trail through the forest to the waterfall."],
      ["activity-jogini-nature-walk", "Nature Walk", 0, "Walk the village path and look at the local trees and birds."],
      ["activity-jogini-photography", "Forest Photography", 0, "Photograph the forest and the waterfall from the trail."],
    ],
  }),
  place({
    id: "place-beas-river",
    name: "Beas River",
    interest: "Adventure",
    image: image("1500375592092-40eb2168fd21"),
    description: "The river beside Manali is used for rafting, riverside camps and short adventure stops.",
    location: "Manali, Himachal Pradesh",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-beas-rafting", "River Rafting", 1500, "Join a guided rafting run on the Beas with safety gear."],
      ["activity-beas-camping", "Riverside Camping", 1200, "Spend a night at a riverside camp with basic facilities."],
      ["activity-beas-cliff-jump", "Cliff Jumping", 400, "Take a supervised jump at a marked river point."],
    ],
  }),
  place({
    id: "place-hadimba-temple",
    name: "Hadimba Temple",
    interest: "Culture",
    image: image("1597074866923-dc0589150358"),
    description: "A wooden temple in a cedar forest, one of the best-known cultural stops in Manali.",
    location: "Manali, Himachal Pradesh",
    durationHours: 1.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-hadimba-temple-visit", "Temple Visit", 0, "Visit the temple courtyard and see its carved wooden doorway."],
      ["activity-hadimba-cedar-walk", "Cedar Forest Walk", 0, "Walk the cedar forest path around the temple."],
      ["activity-hadimba-story-tour", "Local Story Tour", 200, "Hear the local stories of the temple from a guide."],
    ],
  }),
  place({
    id: "place-mall-road",
    name: "Mall Road",
    interest: "Shopping",
    image: image("1506905925346-21bda4d32df4"),
    description: "The central market street of Manali with handicraft shops, woolens and cafés.",
    location: "Manali, Himachal Pradesh",
    durationHours: 2,
    entryCostPerPerson: 0,
    activities: [
      ["activity-mall-road-handicraft", "Handicraft Shopping", 0, "Browse the handicraft and woolen shops along the street."],
      ["activity-mall-road-tibetan-market", "Tibetan Market Walk", 0, "Walk through the Tibetan market and see its stalls."],
      ["activity-mall-road-cafe", "Café Stop", 400, "Take a break at a local café on the street."],
    ],
  }),
  place({
    id: "place-old-manali",
    name: "Old Manali",
    interest: "Sightseeing",
    image: image("1464822759023-fed622ff2c3b"),
    description: "An old village part of Manali with small lanes, cafés and views of the mountains.",
    location: "Old Manali, Himachal Pradesh",
    durationHours: 2,
    entryCostPerPerson: 0,
    activities: [
      ["activity-old-manali-village-walk", "Village Walk", 0, "Walk the old village lanes and see the wooden houses."],
      ["activity-old-manali-cafes", "Café Hopping", 500, "Visit two or three small cafés in Old Manali."],
      ["activity-old-manali-river-photo", "Riverside Photography", 0, "Photograph the river and the mountain view."],
    ],
  }),
];

const jaipur = [
  place({
    id: "place-amber-fort",
    name: "Amber Fort",
    interest: "Culture",
    image: image("1477587458883-47145ed94245"),
    description: "A hilltop fort with royal courtyards, mirror halls and long ramparts above Maota Lake.",
    location: "Amer, Jaipur",
    durationHours: 3,
    entryCostPerPerson: 500,
    activities: [
      ["activity-amber-fort-tour", "Amber Fort Tour", 500, "Walk through the main courtyards and halls with a guide."],
      ["activity-amber-sheesh-mahal", "Sheesh Mahal Visit", 0, "See the mirror hall inside the fort."],
      ["activity-amber-rampart-photo", "Rampart Photography", 0, "Photograph the fort walls and the lake from the ramparts."],
    ],
  }),
  place({
    id: "place-hawa-mahal",
    name: "Hawa Mahal",
    interest: "Sightseeing",
    image: image("1599661046289-e31897846e41"),
    description: "The pink Palace of Winds, known for its honeycomb windows in the old city.",
    location: "Jaipur, Rajasthan",
    durationHours: 1.5,
    entryCostPerPerson: 200,
    activities: [
      ["activity-hawa-mahal-visit", "Palace of Winds Visit", 200, "Climb inside the palace and look out from its windows."],
      ["activity-hawa-rooftop-view", "Old City Rooftop View", 0, "See the palace facade from a café rooftop across the road."],
      ["activity-hawa-street-photo", "Street Photography", 0, "Photograph the pink facades and the busy street."],
    ],
  }),
  place({
    id: "place-city-palace",
    name: "City Palace",
    interest: "Culture",
    image: image("1603262110263-fb0112e7cc33"),
    description: "The royal palace complex of Jaipur with courtyards, museums and a textile gallery.",
    location: "Jaipur, Rajasthan",
    durationHours: 2.5,
    entryCostPerPerson: 700,
    activities: [
      ["activity-city-palace-museum", "Palace Museum Tour", 700, "Visit the palace museums and their royal collections."],
      ["activity-city-palace-courtyard", "Courtyard Walk", 0, "Walk through the main courtyards and gateways."],
      ["activity-city-palace-art", "Royal Art Gallery", 0, "Look at the paintings and royal objects in the gallery."],
    ],
  }),
  place({
    id: "place-nahargarh-fort",
    name: "Nahargarh Fort",
    interest: "Sightseeing",
    image: image("1722577359807-96d328b8b303"),
    description: "A fort on the Aravalli ridge with the best sunset view over Jaipur.",
    location: "Jaipur, Rajasthan",
    durationHours: 2.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-nahargarh-sunset", "Sunset Viewpoint", 0, "Watch the sun set over the city from the fort wall."],
      ["activity-nahargarh-fort-walk", "Fort Walk", 0, "Walk the fort ramparts and courtyards."],
      ["activity-nahargarh-wax-museum", "Wax Museum Visit", 300, "Visit the small wax museum inside the fort area."],
    ],
  }),
  place({
    id: "place-johari-bazaar",
    name: "Johari Bazaar",
    interest: "Shopping",
    image: image("1516450360452-9312f5e86fc7"),
    description: "The old jewellery market of Jaipur, with bangles, gemstones and street food.",
    location: "Jaipur, Rajasthan",
    durationHours: 2,
    entryCostPerPerson: 0,
    activities: [
      ["activity-johari-jewellery", "Jewellery Shopping", 0, "Browse the jewellery shops of the bazaar."],
      ["activity-johari-bangle-walk", "Bangle Market Walk", 0, "Walk the bangle lanes and see the local crafts."],
      ["activity-johari-street-food", "Street Food Tasting", 300, "Try a few local snacks at the bazaar stalls."],
    ],
  }),
  place({
    id: "place-chokhi-dhani",
    name: "Chokhi Dhani Village",
    interest: "Food",
    image: image("1585937421612-70a008356fbe"),
    description: "A village-style resort on the edge of Jaipur with a Rajasthani thali and folk shows.",
    location: "Jaipur, Rajasthan",
    durationHours: 3,
    entryCostPerPerson: 0,
    bestTimeOfDay: "Evening",
    activities: [
      ["activity-chokhi-thali", "Rajasthani Thali Dinner", 900, "Eat a traditional Rajasthani thali at the village."],
      ["activity-chokhi-folk-dance", "Folk Dance Show", 0, "Watch the evening folk dance and music."],
      ["activity-chokhi-village", "Village Activities", 300, "Try the village games and craft stalls."],
    ],
  }),
];

const kerala = [
  place({
    id: "place-alleppey-backwaters",
    name: "Alleppey Backwaters",
    interest: "Nature",
    image: image("1602216056096-3b40cc0c9944"),
    description: "The palm-lined backwater canals of Alappuzha, seen by houseboat or canoe.",
    location: "Alappuzha, Kerala",
    durationHours: 4,
    entryCostPerPerson: 0,
    activities: [
      ["activity-alleppey-houseboat", "Houseboat Cruise", 1500, "Cruise the backwater canals on a shared houseboat."],
      ["activity-alleppey-canoe", "Canoe Ride", 600, "Take a small canoe through the narrow canals."],
      ["activity-alleppey-village-walk", "Village Walk", 0, "Walk beside the canals and see the village houses."],
    ],
  }),
  place({
    id: "place-munnar-tea-gardens",
    name: "Munnar Tea Gardens",
    interest: "Nature",
    image: image("1593693397690-362cb9666fc2"),
    description: "The tea-covered hills around Munnar, with plantation walks and tea tasting.",
    location: "Munnar, Kerala",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-munnar-tea-tour", "Tea Plantation Tour", 200, "Walk a tea estate with a guide and see the plucking process."],
      ["activity-munnar-tea-tasting", "Tea Tasting", 100, "Taste a few local teas at the estate tea shop."],
      ["activity-munnar-viewpoint-walk", "Viewpoint Walk", 0, "Walk to a hill viewpoint above the tea gardens."],
    ],
  }),
  place({
    id: "place-kovalam-beach",
    name: "Kovalam Beach",
    interest: "Beaches",
    image: image("1596178065887-1198b6148b2b"),
    description: "A palm-lined beach in south Kerala with a lighthouse and calm swimming areas.",
    location: "Kovalam, Kerala",
    durationHours: 2.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-kovalam-lighthouse-walk", "Lighthouse Beach Walk", 0, "Walk the beach below the lighthouse."],
      ["activity-kovalam-swimming", "Swimming", 0, "Swim in the marked calm water area."],
      ["activity-kovalam-sunset", "Sunset Photography", 0, "Photograph the sunset from the beach."],
    ],
  }),
  place({
    id: "place-varkala-cliff",
    name: "Varkala Cliff",
    interest: "Relaxation",
    image: image("1510414842594-a61c69b5ae57"),
    description: "A red cliff above Papanasam Beach with a walkway of cafés and sea views.",
    location: "Varkala, Kerala",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-varkala-cliff-walk", "Cliff Promenade Walk", 0, "Walk the cliff path above the beach."],
      ["activity-varkala-beach-relax", "Beach Relaxation", 0, "Spend time on the beach below the cliff."],
      ["activity-varkala-seafood", "Seafood Dinner", 600, "Eat a seafood dinner at a cliff café."],
    ],
  }),
  place({
    id: "place-kathakali-centre",
    name: "Kerala Kathakali Centre",
    interest: "Culture",
    image: image("1514525253161-7a46d19cd819"),
    description: "A performance venue in Fort Kochi for Kathakali, classical dance and local art forms.",
    location: "Fort Kochi, Kerala",
    durationHours: 2,
    entryCostPerPerson: 0,
    bestTimeOfDay: "Evening",
    activities: [
      ["activity-kathakali-show", "Kathakali Show", 700, "Watch a Kathakali performance with its make-up and costumes."],
      ["activity-kathakali-dance-class", "Classical Dance Class", 500, "Join a short beginner class in a classical dance form."],
      ["activity-kathakali-theyyam", "Theyyam Performance", 400, "See a Theyyam performance when it is scheduled."],
    ],
  }),
  place({
    id: "place-kerala-sadya",
    name: "Kerala Sadya Restaurant",
    interest: "Food",
    image: image("1505253716362-afaea1d3d1af"),
    description: "A local restaurant that serves the traditional Kerala sadya on a banana leaf.",
    location: "Kochi, Kerala",
    durationHours: 1.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-sadya-lunch", "Sadya Lunch", 500, "Eat a full sadya lunch served on a banana leaf."],
      ["activity-sadya-dinner", "Banana Leaf Dinner", 600, "Try a dinner thali with local curries and payasam."],
      ["activity-sadya-coffee", "Filter Coffee Stop", 150, "Take a short break with Kerala filter coffee."],
    ],
  }),
];

const rishikesh = [
  place({
    id: "place-shivpuri-rafting",
    name: "Shivpuri Rafting Point",
    interest: "Adventure",
    image: image("1548013146-72479768bada"),
    description: "The main rafting start point on the Ganga near Rishikesh, with graded river sections.",
    location: "Shivpuri, Rishikesh",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-shivpuri-rafting", "River Rafting", 1500, "Join a guided rafting run with safety gear and a trained guide."],
      ["activity-shivpuri-cliff-jump", "Cliff Jumping", 400, "Jump from a marked rock with a guide on the river."],
      ["activity-shivpuri-camping", "Riverside Camping", 1200, "Stay at a riverside camp with basic tents and meals."],
    ],
  }),
  place({
    id: "place-neer-garh-waterfall",
    name: "Neer Garh Waterfall",
    interest: "Nature",
    image: image("1432405972618-c60b0225b8f9"),
    description: "A small waterfall in the forest above Rishikesh, reached by a short trail.",
    location: "Neer Garh, Rishikesh",
    durationHours: 2,
    entryCostPerPerson: 0,
    activities: [
      ["activity-neer-garh-trek", "Waterfall Trek", 0, "Walk the forest trail to the waterfall."],
      ["activity-neer-garh-nature-walk", "Nature Walk", 0, "Walk the surrounding forest path and look at the plants."],
      ["activity-neer-garh-photo", "Photography Stop", 0, "Photograph the waterfall and the forest stream."],
    ],
  }),
  place({
    id: "place-triveni-ghat",
    name: "Triveni Ghat",
    interest: "Culture",
    image: image("1609947017136-9daf32a5eb16"),
    description: "The main river ghat in Rishikesh, known for the evening Ganga aarti.",
    location: "Rishikesh, Uttarakhand",
    durationHours: 1.5,
    entryCostPerPerson: 0,
    bestTimeOfDay: "Evening",
    activities: [
      ["activity-triveni-aarti", "Ganga Aarti", 0, "Attend the evening lamp ceremony at the ghat."],
      ["activity-triveni-temple", "Temple Visit", 0, "Visit the small temples beside the ghat."],
      ["activity-triveni-boat", "Evening Boat Ride", 300, "Take a short boat ride on the Ganga at dusk."],
    ],
  }),
  place({
    id: "place-ganga-riverside",
    name: "Ganga Riverside Beach",
    interest: "Relaxation",
    image: image("1605649487212-47bdab064df7"),
    description: "A quiet sandy stretch on the Ganga where travellers walk, sit and join morning yoga.",
    location: "Rishikesh, Uttarakhand",
    durationHours: 2,
    entryCostPerPerson: 0,
    activities: [
      ["activity-ganga-riverside-walk", "Riverside Walk", 0, "Walk along the river bank and the beach."],
      ["activity-ganga-sunrise-yoga", "Sunrise Yoga", 300, "Join a guided yoga session at sunrise."],
      ["activity-ganga-beach-relax", "Beach Relaxation", 0, "Sit on the sand and enjoy the river view."],
    ],
  }),
  place({
    id: "place-laxman-jhula",
    name: "Laxman Jhula",
    interest: "Sightseeing",
    image: image("1597074866923-dc0589150358"),
    description: "The iron suspension bridge over the Ganga, with temples, cafés and river views.",
    location: "Rishikesh, Uttarakhand",
    durationHours: 1.5,
    entryCostPerPerson: 0,
    activities: [
      ["activity-laxman-bridge-walk", "Suspension Bridge Walk", 0, "Walk across the bridge and see the river below."],
      ["activity-laxman-river-cafe", "Riverside Café Stop", 400, "Take a break at a riverside café near the bridge."],
      ["activity-laxman-temple", "Temple Visit", 0, "Visit the small temples around the bridge."],
    ],
  }),
  place({
    id: "place-kunjapuri-temple",
    name: "Kunjapuri Temple",
    interest: "Sightseeing",
    image: image("1506905925346-21bda4d32df4"),
    description: "A hilltop temple north of Rishikesh, known for sunrise views of the Himalayan peaks.",
    location: "Kunjapuri, Uttarakhand",
    durationHours: 3,
    entryCostPerPerson: 0,
    activities: [
      ["activity-kunjapuri-sunrise-trek", "Sunrise Trek", 200, "Trek to the temple in the early morning for the sunrise."],
      ["activity-kunjapuri-temple-visit", "Temple Visit", 0, "Visit the temple at the top of the hill."],
      ["activity-kunjapuri-viewpoint", "Mountain Viewpoint", 0, "Look at the Himalayan range from the hilltop viewpoint."],
    ],
  }),
];

import { goaStarterPlaces, starterTicketPricing } from "./goaSeedInventory.js";

const catalogs = { manali, jaipur, kerala, rishikesh };

// A fresh copy for each destination id, or null when that destination keeps its own list (Goa).
export function defaultPlacesFor(id) {
  const places = catalogs[id];
  return places ? structuredClone(places) : null;
}

// The starter places a seeded destination gets, as they look after normalization. Goa keeps its own
// list, so it comes from shared/goaSeedInventory.js. Returns null when the id is not a seeded one.
export function starterPlacesFor(id) {
  const key = String(id || "").toLowerCase().trim();
  if (key === "goa") return goaStarterPlaces();
  return defaultPlacesFor(key) || null;
}

// One-time cleanup for destinations already saved in the database (and for the sample defaults).
// It replaces the long legacy place list (many rows with no image and no activities) with this catalog.
// A version stamp makes it run once, so later admin edits are kept.
export const PLACE_CATALOG_VERSION = "starter-six-places-three-activities-v4";

// Only the seeded destination ids get starter places. A destination the admin created keeps its own
// places, even when its name or URL looks like a seeded one ("manali", "jaipur", ...).
const catalogFor = (destination) => {
  const id = String(destination?.id || "").toLowerCase().trim();
  return catalogs[id] ? id : "";
};

// True when a saved place or place:activity key still points at the new list.
const keyResolves = (places, key) => {
  const value = String(key);
  if (places.some((place) => String(place.id) === value)) return true;
  if (places.some((place) => (place.legacyPlaceIds || []).includes(value))) return true;
  const split = value.indexOf(":");
  if (split < 0) return false;
  return places.some((place) => String(place.id) === value.slice(0, split) &&
    (place.activities || []).some((activity) => String(activity.id) === value.slice(split + 1)));
};

export function normalizeDefaultPlaceCatalog(destination = {}) {
  const planner = destination?.planner && typeof destination.planner === "object" ? destination.planner : {};
  // An admin saved these places. Never replace them, whatever version constant the code carries.
  if (planner.placesEditedByAdmin === true) return destination;
  const catalog = catalogs[catalogFor(destination)];
  if (!catalog) return destination;
  if (planner.placeCatalogVersion === PLACE_CATALOG_VERSION) {
    const saved = planner.places || [];
    if (saved.every((row) => row.admissionPricing && (row.activities || []).every((item) => item.pricing))) return destination;
    const places = saved.map((row) => ({
      ...row,
      admissionPricing: row.admissionPricing ?? starterTicketPricing(row.entryCostPerPerson),
      activities: (row.activities || []).map((item) => ({ ...item, pricing: item.pricing ?? starterTicketPricing(item.costPerPerson) })),
    }));
    return { ...destination, planner: { ...planner, places } };
  }

  const places = structuredClone(catalog);
  const oldPlaces = Array.isArray(planner.places) ? planner.places : [];
  // Old trip drafts and bookings still name old place ids. Attach every old id to a place that exists,
  // so those picks keep working after the list changes.
  for (const old of oldPlaces) {
    const oldId = String(old?.id || "");
    if (!oldId) continue;
    const target = places.find((place) => place.id === oldId) ||
      places.find((place) => place.interest === old.interest) || places[0];
    if (!target || target.id === oldId) continue;
    target.legacyPlaceIds = [...new Set([...(target.legacyPlaceIds || []), oldId, ...(old.legacyPlaceIds || [])])];
  }

  const interests = (Array.isArray(planner.interests) ? planner.interests : [])
    .filter((interest) => places.some((place) => place.interest === interest?.name));
  // The catalog places need their interests to exist, or checkTrip rejects a place the visitor can see.
  const interestId = (name) => `interest-${String(name).toLowerCase().trim()
    .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  for (const place of places) {
    for (const name of [place.interest, ...(place.activities || []).map((item) => item.interest)]) {
      if (typeof name !== "string" || !name.trim() || interests.some((item) => item.name === name)) continue;
      interests.push({ id: interestId(name), name });
    }
  }
  const next = { ...planner, placeCatalogVersion: PLACE_CATALOG_VERSION, places, interests };

  if (planner.recommendedPackage) {
    const recommended = { ...planner.recommendedPackage };
    if (Array.isArray(recommended.activities)) {
      const valid = [...new Set(recommended.activities.map(String).filter((key) => keyResolves(places, key)))];
      if (valid.length) recommended.activities = valid;
      else delete recommended.activities;
    }
    if (Array.isArray(recommended.interests)) {
      recommended.interests = recommended.interests.filter((name) => places.some((place) => place.interest === name));
    }
    next.recommendedPackage = recommended;
  }

  return { ...destination, planner: next };
}

export default catalogs;
