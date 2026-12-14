import { sampleTicketPricing } from "./planner/sampleData.js";

export const GOA_INVENTORY_VERSION = "goa-six-places-three-activities-v10";
export const GOA_ACTIVITY_VERSION = "goa-place-activities-v1";
// Fills a missing minimum age (and a missing child policy) on saved starter activities once.
// Admin prices and admin-set ages are never changed.
export const GOA_ACTIVITY_POLICY_VERSION = "goa-activity-ages-v1";

// Starter child fares are saved amounts. Only the seed rates are reduced later.
export function starterTicketPricing(price, options = {}) {
  return sampleTicketPricing(price, options);
}

const goaPlaces = [
  {
    id: "place-baga-beach",
    name: "Baga Beach",
    interest: "Beaches",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=85",
    description: "A lively North Goa shoreline beside Baga Creek.",
    aliases: ["Baga Beach"],
    activities: [
      ["activity-parasailing", "Parasailing", "Adventure", "Parasailing is offered along this beach stretch.", ["parasailing"], { cost: 1200, minAge: 12 }],
      ["activity-baga-dolphins", "Dolphin Spotting Boat Ride", "Adventure", "Take a short boat ride from Baga Creek to look for dolphins.", ["dolphin spotting"], { cost: 500, minAge: 5 }],
      ["activity-shoreline-walk", "Shoreline Walk", "Beaches", "Walk along the Baga shoreline and creek-side sands.", [], { cost: 0 }],
      ["activity-beach-photography", "Beach Photography", "Beaches", "Take photos of the beach and creek-side scenery.", ["beach photography"], { cost: 100 }],
      ["activity-baga-coastal-walk", "Guided Coastal Walk", "Beaches", "Walk the coast with a local guide and learn about the beach and creek.", ["coastal walk"], { cost: 150, minAge: 5 }],
    ],
  },
  {
    id: "place-titos-lane",
    name: "Tito’s Lane",
    interest: "Nightlife",
    bestTimeOfDay: "Evening",
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=85",
    description: "Baga’s well-known lane of nightclubs and evening venues.",
    aliases: ["Nightlife spot 1", "Nightlife spot 2"],
    activities: [
      ["activity-nightlife-clubs", "Explore the Nightclubs", "Nightlife", "Visit the nightclubs along Tito’s Lane.", [], { cost: 800, minAge: 18 }],
      ["activity-nightlife-music", "Live Music Evening", "Nightlife", "Look for live music at the lane’s evening venues.", [], { cost: 0 }],
      ["activity-nightlife-photo-walk", "Evening Street Photo Walk", "Nightlife", "Take an evening walk and photograph the lively street scene.", ["street photo walk"], { cost: 100, minAge: 5 }],
      ["activity-titos-food-crawl", "Street Food Crawl", "Nightlife", "Taste a few local snacks at the food stalls along the lane.", ["food crawl"], { cost: 350, minAge: 5 }],
    ],
  },
  {
    id: "place-dona-paula-promenade",
    name: "Dona Paula Promenade",
    bestTimeOfDay: "Evening",
    interest: "Relaxation",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85",
    description: "A waterfront promenade overlooking the meeting of the Zuari and Mandovi rivers.",
    aliases: ["Dona Paula Promenade"],
    activities: [
      ["activity-dona-paula-walk", "Waterfront Walk", "Relaxation", "Take a relaxed walk along the waterfront.", [], { cost: 0 }],
      ["activity-dona-paula-view", "Coastal View Stop", "Relaxation", "Pause at the promenade to enjoy the coastal view.", [], { cost: 0 }],
      ["activity-dona-paula-photography", "Coastal Photography", "Relaxation", "Photograph the waterfront and surrounding coastline.", ["coastal photography"], { cost: 100 }],
      ["activity-dona-paula-sunset", "Sunset Viewpoint", "Relaxation", "Watch the sun set over the river mouth from the promenade.", ["sunset point"], { cost: 0, bestTimeOfDay: "Evening" }],
    ],
  },
  {
    id: "place-dudhsagar-falls",
    name: "Dudhsagar Falls",
    bestTimeOfDay: "Morning",
    interest: "Adventure",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=85",
    description: "A four-tiered waterfall in the Bhagwan Mahavir Wildlife Sanctuary, reached by an authorized trek or permitted vehicle route.",
    aliases: ["Dudhsagar Falls"],
    activities: [
      ["activity-dudhsagar-trek", "Dudhsagar Trek", "Adventure", "Reach the falls on an authorized trek route.", ["dudhsagar-trek"], { cost: 1500, minAge: 8 }],
      ["activity-dudhsagar-jeep", "Jeep Safari to the Falls", "Adventure", "Travel the permitted forest route to the falls in a shared jeep.", ["jeep safari"], { cost: 900, minAge: 5 }],
      ["activity-dudhsagar-nature-walk", "Guided Nature Walk", "Adventure", "Walk a forest trail with a guide and look at the local plants and birds.", ["nature walk"], { cost: 250, minAge: 6 }],
      ["activity-falls-view", "Waterfall View Stop", "Adventure", "Stop at the permitted viewing area to see the falls.", [], { cost: 0 }],
      ["activity-falls-photography", "Waterfall Photography", "Adventure", "Photograph the waterfall from permitted viewing areas.", ["waterfall photography"], { cost: 100 }],
    ],
  },
  {
    id: "place-anjuna-flea-market",
    name: "Anjuna Flea Market",
    bestTimeOfDay: "Morning",
    interest: "Shopping",
    image: "https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=1200&q=85",
    description: "A Wednesday market near Anjuna Beach with clothing, jewellery, crafts and other stalls.",
    aliases: ["Anjuna Flea Market"],
    activities: [
      ["activity-anjuna-market-stalls", "Browse Market Stalls", "Shopping", "Browse the market’s clothing, jewellery and craft stalls.", [], { cost: 0 }],
      ["activity-anjuna-market-crafts", "Look for Local Crafts", "Shopping", "Explore handmade goods and craft stalls.", [], { cost: 0 }],
      ["activity-anjuna-market-photo-walk", "Market Photo Walk", "Shopping", "Walk through the market and photograph its colourful stalls.", ["market photo walk"], { cost: 100, minAge: 5 }],
      ["activity-anjuna-sunset-photo", "Sunset Beach Photography", "Beaches", "Walk to Anjuna Beach and photograph the sunset.", ["anjuna beach photography"], { cost: 0, bestTimeOfDay: "Evening" }],
      ["activity-anjuna-food-tour", "Local Food Tasting", "Shopping", "Taste a few Goan snacks at the market food stalls.", ["food tour"], { cost: 400, minAge: 4 }],
    ],
  },
  {
    id: "place-old-goa",
    name: "Old Goa",
    bestTimeOfDay: "Morning",
    interest: "Culture",
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=85",
    description: "Goa’s historic former capital, home to the UNESCO-listed Churches and Convents of Goa.",
    aliases: ["Old Goa"],
    activities: [
      ["activity-bom-jesus-visit", "Visit the Basilica of Bom Jesus", "Culture", "Visit the Church of Bom Jesus, part of the Old Goa World Heritage property.", ["church sightseeing"], { cost: 0 }],
      ["activity-se-cathedral-visit", "Visit Sé Cathedral", "Culture", "Explore the historic Sé Cathedral in Old Goa.", [], { cost: 0 }],
      ["activity-old-goa-heritage-walk", "Churches and Convents Walk", "Culture", "Walk among Old Goa’s historic church and convent landmarks.", [], { cost: 0 }],
      ["activity-old-goa-guided-tour", "Guided Heritage Tour", "Culture", "Join a guide for the history of the churches and convents.", ["heritage tour"], { cost: 200, minAge: 5 }],
      ["activity-old-goa-photography", "Cultural Photography Walk", "Culture", "Photograph the facades and courtyards of Old Goa.", ["cultural photography"], { cost: 150, minAge: 6 }],
    ],
  },
];

// The starter places as normalizeGoaInventory writes them (fixed seed costs and length).
// Used only to tell an admin edit from the untouched seed list.
export function goaStarterPlaces() {
  return goaPlaces.map((spec) => ({
    id: spec.id,
    name: spec.name,
    bestTimeOfDay: spec.bestTimeOfDay,
    interest: spec.interest,
    entryCostPerPerson: 0,
    admissionPricing: { mode: "free" },
    durationHours: 2,
    activities: spec.activities.map(([id, name, interest, description, , options = {}]) => ({
      id,
      name,
      description,
      interest: interest || spec.interest,
      costPerPerson: Number(options.cost) || 0,
      pricing: starterTicketPricing(Number(options.cost) || 0),
      ...(Number(options.minAge) > 0 ? { minAge: Number(options.minAge) } : {}),
    })),
  }));
}

// Starter activities per place, used to top up Goa places that are already saved.
// An activity that is already saved is never added twice. An admin-deleted activity stays deleted
// because the version stamp stops a second top-up.
export function goaActivitySamples() {
  return goaPlaces.map((spec) => ({
    id: spec.id,
    name: spec.name,
    aliases: spec.aliases || [],
    activities: spec.activities.map(([id, name, interest, description, , options = {}]) => ({
      id,
      name,
      description,
      interest: interest || spec.interest,
      costPerPerson: Number(options.cost) || 0,
      ...(Number(options.minAge) > 0 ? { minAge: Number(options.minAge) } : {}),
    })),
  }));
}

// Minimum ages and starter prices for saved Goa activities. It is used only to fill a missing
// minimum age or child policy, never to change an admin price.
export function goaActivityPolicy() {
  return goaPlaces.map((spec) => ({
    id: spec.id,
    name: spec.name,
    aliases: spec.aliases || [],
    activities: spec.activities.map(([id, name, , , aliases = [], options = {}]) => ({
      id,
      name,
      aliases: [name, ...aliases],
      minAge: Number(options.minAge) || 0,
      cost: Number(options.cost) || 0,
    })),
  }));
}

// Sample images used to prefill the Goa category image fields in admin.
const goaCategorySampleImages = {
  Beaches: goaPlaces.find((place) => place.id === "place-baga-beach")?.image,
  Nightlife: goaPlaces.find((place) => place.id === "place-titos-lane")?.image,
  Relaxation: goaPlaces.find((place) => place.id === "place-dona-paula-promenade")?.image,
  Adventure: goaPlaces.find((place) => place.id === "place-dudhsagar-falls")?.image,
  Shopping: goaPlaces.find((place) => place.id === "place-anjuna-flea-market")?.image,
  Culture: goaPlaces.find((place) => place.id === "place-old-goa")?.image,
  Nature: goaPlaces.find((place) => place.id === "place-cotigao-wildlife-sanctuary")?.image,
};

// Goa-only examples for the newer stay and transport fields. These are sample
// planner values; existing non-empty admin data is always kept.
// One-time sample rates per person per day. Keep removed options removed after admin edits.
const bothRates = {
  "hotel-goa-comfort-stay-1": { Breakfast: 190 },
  "hotel-palm-breeze-resort-2": { Breakfast: 220 },
  "hotel-coconut-grove-retreat-3": { Breakfast: 270, Lunch: 850, Dinner: 300 },
  "hotel-luxury-bay-resort-4": { Breakfast: 240 },
  "hotel-sea-pearl-boutique-resort-5": { Breakfast: 290, Lunch: 310, Dinner: 330 },
  "hotel-fontainhas-heritage-inn": { Breakfast: 210 },
};

export function seedGoaBothMeals(id, planner) {
  if (id !== "goa" || planner?.goaBothMealsSeeded || !planner?.hotels?.length) return planner;
  const hotels = planner.hotels.map(hotel => {
    const rates = bothRates[hotel.id];
    if (!rates || !hotel.meals) return hotel;
    const meals = { ...hotel.meals };
    for (const [meal, both] of Object.entries(rates)) {
      const options = meals[meal];
      if (options?.veg != null && options.nonveg != null && options.both == null) {
        meals[meal] = { ...options, both };
      }
    }
    return { ...hotel, meals };
  });
  return { ...planner, hotels, goaBothMealsSeeded: true };
}

const goaStaySamples = {
  "hotel-goa-comfort-stay-1": {
    rooms: [
      { id: "goa-comfort-standard", label: "Standard double", capacity: 2, pricePerRoomPerNight: 5000, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-comfort-family", label: "Family room", capacity: 4, pricePerRoomPerNight: 8500, available: true, beds: { double: 2, single: 0, sofa: 0 } },
    ],
    freeBedAge: 8,
    extraBedsPerRoom: 1,
    extraBedPricePerNight: 900,
    mealPlan: "Breakfast",
    vegPricePerPersonPerDay: 150,
    nonVegPricePerPersonPerDay: 250,
    inclusions: ["Air conditioning", "Wi-Fi", "Swimming pool access"],
    foodMenu: [
      { id: "goa-comfort-breakfast-veg", name: "Goan vegetarian breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-comfort-breakfast-local", name: "Local breakfast platter", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-comfort-lunch-veg", name: "Vegetarian thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 350 },
      { id: "goa-comfort-lunch-fish", name: "Goan fish thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 500 },
    ],
  },
  "hotel-palm-breeze-resort-2": {
    rooms: [
      { id: "goa-palm-standard", label: "Garden double", capacity: 2, pricePerRoomPerNight: 7000, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-palm-family", label: "Family suite", capacity: 4, pricePerRoomPerNight: 11800, available: true, beds: { double: 1, single: 2, sofa: 0 } },
    ],
    freeBedAge: 8,
    extraBedsPerRoom: 1,
    extraBedPricePerNight: 1200,
    mealPlan: "Breakfast",
    vegPricePerPersonPerDay: 150,
    nonVegPricePerPersonPerDay: 250,
    inclusions: ["Pool access", "Wi-Fi", "Garden seating"],
    foodMenu: [
      { id: "goa-palm-breakfast", name: "Resort breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-palm-lunch-veg", name: "Vegetarian lunch plate", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 400 },
      { id: "goa-palm-lunch-seafood", name: "Goan seafood lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 650 },
    ],
  },
  "hotel-coconut-grove-retreat-3": {
    rooms: [
      { id: "goa-coconut-cottage", label: "Garden cottage", capacity: 2, pricePerRoomPerNight: 9000, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-coconut-family", label: "Family cottage", capacity: 4, pricePerRoomPerNight: 15000, available: true, beds: { double: 2, single: 0, sofa: 0 } },
    ],
    freeBedAge: 6,
    extraBedsPerRoom: 1,
    extraBedPricePerNight: 1500,
    mealPlan: "Half board",
    vegPricePerPersonPerDay: 450,
    nonVegPricePerPersonPerDay: 650,
    inclusions: ["Wi-Fi", "Pool access", "Beach shuttle"],
    foodMenu: [
      { id: "goa-coconut-breakfast", name: "Cottage breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-coconut-lunch-veg", name: "Vegetarian lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 450 },
      { id: "goa-coconut-lunch-fish", name: "Fish curry lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 650 },
    ],
  },
  "hotel-luxury-bay-resort-4": {
    rooms: [
      { id: "goa-bay-deluxe", label: "Bay-view deluxe", capacity: 2, pricePerRoomPerNight: 15000, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-bay-suite", label: "Family bay suite", capacity: 4, pricePerRoomPerNight: 25000, available: true, beds: { double: 2, single: 0, sofa: 0 } },
    ],
    freeBedAge: 5,
    extraBedsPerRoom: 1,
    extraBedPricePerNight: 2000,
    mealPlan: "Breakfast",
    vegPricePerPersonPerDay: 150,
    nonVegPricePerPersonPerDay: 250,
    inclusions: ["Sea-view balcony", "Pool and fitness access", "Wi-Fi"],
    foodMenu: [
      { id: "goa-bay-breakfast", name: "Resort breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-bay-lunch", name: "Chef's Goan lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 900 },
    ],
  },
  "hotel-sea-pearl-boutique-resort-5": {
    rooms: [
      { id: "goa-sea-pearl-room", label: "Boutique sea-view room", capacity: 2, pricePerRoomPerNight: 18000, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-sea-pearl-suite", label: "Sea-view suite", capacity: 4, pricePerRoomPerNight: 30000, available: true, beds: { double: 2, single: 0, sofa: 0 } },
    ],
    freeBedAge: 5,
    extraBedsPerRoom: 0,
    extraBedPricePerNight: 0,
    mealPlan: "Full board",
    vegPricePerPersonPerDay: 750,
    nonVegPricePerPersonPerDay: 1000,
    inclusions: ["Sea-view balcony", "Pool access", "Wi-Fi"],
    foodMenu: [
      { id: "goa-sea-pearl-breakfast", name: "Boutique breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-sea-pearl-lunch", name: "Coastal lunch plate", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 0 },
    ],
  },
  "hotel-goa-backpackers-hostel": {
    rooms: [
      { id: "goa-hostel-dorm", label: "Shared dorm room", capacity: 2, pricePerRoomPerNight: 1800, available: true, beds: { double: 0, single: 2, sofa: 0 } },
      { id: "goa-hostel-private", label: "Private double room", capacity: 2, pricePerRoomPerNight: 2200, available: true, beds: { double: 1, single: 0, sofa: 0 } },
    ],
    freeBedAge: 10,
    extraBedsPerRoom: 0,
    extraBedPricePerNight: 0,
    mealPlan: "Room only",
    inclusions: ["Shared lounge", "Wi-Fi", "Lockable storage", "Common kitchen"],
    foodMenu: [
      { id: "goa-hostel-breakfast", name: "Simple breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 180 },
      { id: "goa-hostel-breakfast-goan", name: "Goan breakfast plate", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 260 },
    ],
  },
  "hotel-fontainhas-heritage-inn": {
    rooms: [
      { id: "goa-fontainhas-classic", label: "Heritage double", capacity: 2, pricePerRoomPerNight: 4400, available: true, beds: { double: 1, single: 0, sofa: 0 } },
      { id: "goa-fontainhas-family", label: "Family heritage room", capacity: 4, pricePerRoomPerNight: 7600, available: true, beds: { double: 1, single: 2, sofa: 0 } },
    ],
    freeBedAge: 8,
    extraBedsPerRoom: 1,
    extraBedPricePerNight: 700,
    mealPlan: "Breakfast",
    vegPricePerPersonPerDay: 150,
    nonVegPricePerPersonPerDay: 250,
    inclusions: ["Heritage courtyard", "Wi-Fi", "Air conditioning"],
    foodMenu: [
      { id: "goa-fontainhas-breakfast", name: "Continental breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-fontainhas-lunch", name: "Panjim lunch thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 400 },
    ],
  },
  "hotel-palmside-family-villa": {
    rooms: [
      { id: "goa-villa-two-bedroom", label: "Two-bedroom villa", capacity: 4, pricePerRoomPerNight: 20800, available: true, beds: { double: 2, single: 0, sofa: 0 } },
      { id: "goa-villa-three-bedroom", label: "Three-bedroom villa", capacity: 4, pricePerRoomPerNight: 28000, available: true, beds: { double: 2, single: 2, sofa: 0 } },
    ],
    freeBedAge: 6,
    extraBedsPerRoom: 2,
    extraBedPricePerNight: 1000,
    mealPlan: "Room only",
    inclusions: ["Private kitchen", "Living room", "Wi-Fi", "Garden seating"],
    foodMenu: [
      { id: "goa-villa-breakfast", name: "Villa breakfast basket", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 300 },
      { id: "goa-villa-breakfast-goan", name: "Goan breakfast basket", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 420 },
    ],
  },
};

const goaTransportSamples = {
  "transport-scooter-local-bus-1": { departTime: "06:30", arriveTime: "10:30", returnDepartTime: "14:00", returnArriveTime: "18:00", reportPoint: "Swargate Bus Stand, Pune", returnReportPoint: "Mapusa Bus Stand, Goa", classes: { "goa-bus-non-ac": 500, "goa-bus-ac-seater": 900, "goa-bus-ac-sleeper": 1400 } },
  "transport-rental-car-cab-2": { departTime: "07:00", arriveTime: "10:00", returnDepartTime: "15:00", returnArriveTime: "18:00", classes: { "goa-car-hatchback": 1800, "goa-car-sedan": 2600, "goa-car-suv": 3800 } },
  "transport-private-cab-3": { departTime: "07:00", arriveTime: "10:00", returnDepartTime: "15:00", returnArriveTime: "18:00", classes: { "goa-cab-standard": 3000, "goa-cab-comfort": 4200, "goa-cab-suv": 6000 } },
  "transport-goa-flight": { departTime: "08:00", arriveTime: "10:00", returnDepartTime: "17:00", returnArriveTime: "19:00", reportPoint: "Terminal 3, IGI Airport, Delhi", returnReportPoint: "Dabolim Airport (GOI), Goa", classes: { "goa-flight-economy": 5500, "goa-flight-premium-economy": 9000, "goa-flight-business": 22000 } },
  "transport-goa-flight-mumbai": { departTime: "07:15", arriveTime: "08:30", returnDepartTime: "19:30", returnArriveTime: "20:45", reportPoint: "Terminal 2, CSMI Airport, Mumbai", returnReportPoint: "Dabolim Airport (GOI), Goa", classes: { "goa-flight-bom-economy": 3800, "goa-flight-bom-business": 14500 } },
  "transport-goa-flight-bengaluru": { departTime: "09:10", arriveTime: "10:25", returnDepartTime: "18:00", returnArriveTime: "19:15", reportPoint: "Terminal 1, Kempegowda Airport, Bengaluru", returnReportPoint: "Mopa Airport (GOX), Goa", classes: { "goa-flight-blr-economy": 3400 } },
  "transport-goa-train": { departTime: "06:00", arriveTime: "14:00", returnDepartTime: "15:00", returnArriveTime: "23:00", reportPoint: "CSMT Railway Station, Platform 12, Mumbai", returnReportPoint: "Madgaon Junction (MAO), Goa", classes: { "goa-train-sleeper": 700, "goa-train-3a": 1400, "goa-train-2a": 2100 } },
  "transport-goa-bike": { departTime: "09:00", arriveTime: "09:30", returnDepartTime: "18:00", returnArriveTime: "18:30", classes: { "goa-bike-scooter": 600, "goa-bike-standard": 1000, "goa-bike-premium": 1800 } },
  "transport-goa-local": { departTime: "08:00", arriveTime: "09:00", returnDepartTime: "17:00", returnArriveTime: "18:00", classes: { "goa-local-bus": 150, "goa-local-auto": 350, "goa-local-ferry": 100 } },
  "transport-goa-flight-delhi-aft": { departTime: "13:30", arriveTime: "15:50", returnDepartTime: "16:40", returnArriveTime: "19:00", reportPoint: "Terminal 3, IGI Airport, Delhi", returnReportPoint: "Dabolim Airport (GOI), Goa", classes: { "goa-flight-del-aft-eco": 5800 } },
  "transport-goa-flight-delhi-eve": { departTime: "18:45", arriveTime: "21:05", returnDepartTime: "21:50", returnArriveTime: "00:10", reportPoint: "Terminal 3, IGI Airport, Delhi", returnReportPoint: "Mopa Airport (GOX), Goa", classes: { "goa-flight-del-eve-eco": 6200, "goa-flight-del-eve-prem": 9400 } },
  "transport-goa-flight-mumbai-eve": { departTime: "19:15", arriveTime: "20:30", returnDepartTime: "21:15", returnArriveTime: "22:30", reportPoint: "Terminal 2, CSMI Airport, Mumbai", returnReportPoint: "Dabolim Airport (GOI), Goa", classes: { "goa-flight-bom-eve-eco": 4100 } },
  "transport-goa-train-konkan-night": { departTime: "23:05", arriveTime: "10:45", returnDepartTime: "18:00", returnArriveTime: "05:50", reportPoint: "CSMT Railway Station, Platform 14, Mumbai", returnReportPoint: "Madgaon Junction (MAO), Goa", classes: { "goa-train-konkan-3a": 1550, "goa-train-konkan-2a": 2250 } },
};

const goaExtraScheduledTransport = [
  {
    id: "transport-goa-flight-delhi-aft",
    mode: "Flight",
    name: "Delhi to Goa Afternoon Flight",
    price: 5800,
    returnPrice: 5800,
    priceType: "perPerson",
    pickupId: "delhi",
    pickupType: "none",
    pickupPoints: [],
    doorPickupFee: 0,
    active: true,
    departTime: "13:30",
    arriveTime: "15:50",
    arriveDayOffset: 0,
    returnDepartTime: "16:40",
    returnArriveTime: "19:00",
    returnArriveDayOffset: 0,
    reportPoint: "Terminal 3, IGI Airport, Delhi",
    returnReportPoint: "Dabolim Airport (GOI), Goa",
    daysOfWeek: [0, 1, 3, 5],
    classes: [
      { id: "goa-flight-del-aft-eco", name: "Economy", price: 5800, returnPrice: 5800, priceType: "perPerson" },
    ],
  },
  {
    id: "transport-goa-flight-delhi-eve",
    mode: "Flight",
    name: "Delhi to Goa Evening Flight",
    price: 6200,
    returnPrice: 6200,
    priceType: "perPerson",
    pickupId: "delhi",
    pickupType: "none",
    pickupPoints: [],
    doorPickupFee: 0,
    active: true,
    departTime: "18:45",
    arriveTime: "21:05",
    arriveDayOffset: 0,
    returnDepartTime: "21:50",
    returnArriveTime: "00:10",
    returnArriveDayOffset: 1,
    reportPoint: "Terminal 3, IGI Airport, Delhi",
    returnReportPoint: "Mopa Airport (GOX), Goa",
    daysOfWeek: [2, 4, 6],
    classes: [
      { id: "goa-flight-del-eve-eco", name: "Economy", price: 6200, returnPrice: 6200, priceType: "perPerson" },
      { id: "goa-flight-del-eve-prem", name: "Premium Economy", price: 9400, returnPrice: 9400, priceType: "perPerson" },
    ],
  },
  {
    id: "transport-goa-flight-mumbai-eve",
    mode: "Flight",
    name: "Mumbai to Goa Evening Flight",
    price: 4100,
    returnPrice: 4100,
    priceType: "perPerson",
    pickupId: "mumbai",
    pickupType: "none",
    pickupPoints: [],
    doorPickupFee: 0,
    active: true,
    departTime: "19:15",
    arriveTime: "20:30",
    arriveDayOffset: 0,
    returnDepartTime: "21:15",
    returnArriveTime: "22:30",
    returnArriveDayOffset: 0,
    reportPoint: "Terminal 2, CSMI Airport, Mumbai",
    returnReportPoint: "Dabolim Airport (GOI), Goa",
    daysOfWeek: [2, 4, 6],
    classes: [
      { id: "goa-flight-bom-eve-eco", name: "Economy", price: 4100, returnPrice: 4100, priceType: "perPerson" },
    ],
  },
  {
    id: "transport-goa-train-konkan-night",
    mode: "Train",
    name: "Konkan Kanya Express",
    price: 1550,
    returnPrice: 1550,
    priceType: "perPerson",
    pickupId: "mumbai",
    pickupType: "none",
    pickupPoints: [],
    doorPickupFee: 0,
    active: true,
    departTime: "23:05",
    arriveTime: "10:45",
    arriveDayOffset: 1,
    returnDepartTime: "18:00",
    returnArriveTime: "05:50",
    returnArriveDayOffset: 1,
    reportPoint: "CSMT Railway Station, Platform 14, Mumbai",
    returnReportPoint: "Madgaon Junction (MAO), Goa",
    daysOfWeek: [0, 1, 3, 5],
    classes: [
      { id: "goa-train-konkan-3a", name: "AC 3-Tier (3A)", price: 1550, returnPrice: 1550, priceType: "perPerson" },
      { id: "goa-train-konkan-2a", name: "AC 2-Tier (2A)", price: 2250, returnPrice: 2250, priceType: "perPerson" },
    ],
  },
];

const samplePackage = {
  days: 2,
  hotelId: "hotel-goa-comfort-stay-1",
  transportOption: "transport-scooter-local-bus-1::goa-bus-ac-seater",
  returnTransportOption: "transport-scooter-local-bus-1::goa-bus-ac-seater",
  activities: [
    "place-baga-beach:activity-parasailing",
    "place-titos-lane:activity-nightlife-clubs",
    "place-dona-paula-promenade:activity-dona-paula-walk",
  ],
  interests: ["Beaches", "Nightlife", "Relaxation"],
};

const isBlank = (value) => value === undefined || value === null || value === "";
function fillMissing(target, sample) {
  const next = { ...target };
  Object.entries(sample).forEach(([key, value]) => {
    if (isBlank(next[key]) || (Array.isArray(next[key]) && next[key].length === 0)) next[key] = value;
  });
  return next;
}

function addGoaPlannerSamples(planner) {
  const hotels = (planner.hotels || []).map((hotel) => {
    const sample = goaStaySamples[hotel.id];
    if (!sample) return hotel;
    const currentRooms = Array.isArray(hotel.rooms) ? hotel.rooms : [];
    const hasOnlyLegacyRoom = currentRooms.length > 0 && currentRooms.every((room) => room.id === "legacy-room");
    let rooms = currentRooms;
    if (!currentRooms.length || hasOnlyLegacyRoom) rooms = sample.rooms;
    else rooms = currentRooms.map((room) => {
      const roomSample = sample.rooms.find((candidate) => candidate.id === room.id) ||
        sample.rooms.find((candidate) => candidate.capacity === room.capacity) || sample.rooms[0];
      return fillMissing(room, roomSample);
    });
    return {
      ...fillMissing(hotel, {
        freeBedAge: sample.freeBedAge,
        extraBedsPerRoom: sample.extraBedsPerRoom,
        extraBedPricePerNight: sample.extraBedPricePerNight,
      }),
      rooms,
      mealPlan: isBlank(hotel.mealPlan) ? sample.mealPlan : hotel.mealPlan,
      vegPricePerPersonPerDay: isBlank(hotel.vegPricePerPersonPerDay)
        ? sample.vegPricePerPersonPerDay : hotel.vegPricePerPersonPerDay,
      nonVegPricePerPersonPerDay: isBlank(hotel.nonVegPricePerPersonPerDay)
        ? sample.nonVegPricePerPersonPerDay : hotel.nonVegPricePerPersonPerDay,
      inclusions: Array.isArray(hotel.inclusions) && hotel.inclusions.length ? hotel.inclusions : sample.inclusions,
      foodMenu: Array.isArray(hotel.foodMenu) && hotel.foodMenu.length ? hotel.foodMenu : sample.foodMenu,
    };
  });
  const transport = (planner.transport || []).map((item) => {
    const sample = goaTransportSamples[item.id];
    if (!sample) return item;
    const next = fillMissing(item, {
      departTime: sample.departTime,
      arriveTime: sample.arriveTime,
      arriveDayOffset: 0,
      returnDepartTime: sample.returnDepartTime,
      returnArriveTime: sample.returnArriveTime,
      returnArriveDayOffset: 0,
      ...(sample.reportPoint ? { reportPoint: sample.reportPoint } : {}),
      ...(sample.returnReportPoint ? { returnReportPoint: sample.returnReportPoint } : {}),
    });
    const classes = (item.classes || []).map((cls) => {
      const returnPrice = sample.classes[cls.id];
      return returnPrice === undefined || !isBlank(cls.returnPrice) ? cls : { ...cls, returnPrice };
    });
    return { ...next, returnPrice: isBlank(item.returnPrice) ? item.price : item.returnPrice, classes };
  });
  const existingTransportIds = new Set(transport.map((item) => item.id));
  goaExtraScheduledTransport.forEach((extra) => {
    if (!existingTransportIds.has(extra.id)) transport.push(extra);
  });
  const defaultActivities = ["Baga Beach", "Tito’s Lane", "Dona Paula Promenade"]
    .map((name) => (planner.places || []).find((place) => slug(place.name) === slug(name)))
    .filter((place) => place?.activities?.[0]?.id)
    .map((place) => `${place.id}:${place.activities[0].id}`);
  const packageDefaults = { ...samplePackage, activities: defaultActivities };
  const recommendedPackage = planner.recommendedPackage && typeof planner.recommendedPackage === "object"
    ? fillMissing(planner.recommendedPackage, packageDefaults)
    : packageDefaults;
  return { ...planner, hotels, transport, recommendedPackage };
}

// Beds and the family bed policy for hotels that are already saved. It only fills blank fields and
// replaces the auto-made legacy room, so admin edits, prices and photos are kept.
export function backfillHotelBedSamples(destination, samples = goaStaySamples) {
  const planner = destination?.planner;
  if (!planner || !Array.isArray(planner.hotels)) return destination;
  let changed = false;
  const hotels = planner.hotels.map((hotel) => {
    const sample = samples[hotel.id];
    if (!sample) return hotel;
    const currentRooms = Array.isArray(hotel.rooms) ? hotel.rooms : [];
    const onlyLegacyRooms = !currentRooms.length ||
      currentRooms.every((room) => String(room?.id || "").startsWith("legacy-"));
    let rooms = currentRooms;
    if (onlyLegacyRooms) {
      rooms = sample.rooms;
      changed = true;
    } else {
      rooms = currentRooms.map((room) => {
        const roomSample = sample.rooms.find((candidate) => candidate.id === room.id) ||
          sample.rooms.find((candidate) => candidate.capacity === room.capacity) || sample.rooms[0];
        if (room.beds || !roomSample?.beds) return room;
        changed = true;
        return { ...room, beds: { ...roomSample.beds } };
      });
    }
    const next = {
      ...hotel,
      rooms: rooms.map((room) => {
        const starter = sample.rooms.find((candidate) => candidate.id === room.id && candidate.capacity === room.capacity);
        if (!starter || room.maxGuests != null) return room;
        changed = true;
        return { ...room, maxGuests: room.capacity + Math.max(1, hotel.extraBedsPerRoom ?? sample.extraBedsPerRoom) };
      }),
    };
    if (isBlank(hotel.freeBedAge) && sample.freeBedAge !== undefined) {
      next.freeBedAge = sample.freeBedAge;
      changed = true;
    }
    if (isBlank(hotel.extraBedsPerRoom) && sample.extraBedsPerRoom !== undefined) {
      next.extraBedsPerRoom = sample.extraBedsPerRoom;
      changed = true;
    }
    if (isBlank(hotel.extraBedPricePerNight) && sample.extraBedPricePerNight !== undefined) {
      next.extraBedPricePerNight = sample.extraBedPricePerNight;
      changed = true;
    }
    return next;
  });
  if (!changed) return destination;
  return { ...destination, planner: { ...planner, hotels } };
}

const slug = (value) => String(value || "").toLowerCase().trim()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const matchByName = (rows, names) => rows.find((row) => names.some((name) => slug(row?.name) === slug(name)));

// Spread the times over the day. Each place starts at its own time, so its activities cover
// different parts of the day.
const GOA_BEST_TIMES = ["Morning", "Afternoon", "Evening", "Night"];
const goaBestTimeIndex = (value) => Array.from(String(value))
  .reduce((sum, char) => sum + char.charCodeAt(0), 0) % GOA_BEST_TIMES.length;
// Only the seeded Goa id holds the starter list. A destination the admin created keeps its own places,
// even when its name or URL looks like Goa.
const isGoa = (destination) => slug(destination?.id) === "goa";

// Older saved inventories can already be current but lack the place time.
export function fillGoaPlaceTimes(destination) {
  const places = destination?.planner?.places;
  if (!isGoa(destination) || !Array.isArray(places)) return destination;
  let changed = false;
  const updated = places.map((place) => {
    if (!place || place.bestTimeOfDay || /^(morning|afternoon|evening|night|any)$/i.test(place.bestTime)) return place;
    const spec = goaPlaces.find((item) => item.id === place.id || slug(item.name) === slug(place.name));
    if (!spec) return place;
    changed = true;
    return { ...place, bestTimeOfDay: spec.bestTimeOfDay };
  });
  return changed ? { ...destination, planner: { ...destination.planner, places: updated } } : destination;
}

function addGoaCategorySampleImages(destination) {
  const planner = destination?.planner;
  if (!planner || !Array.isArray(planner.interests)) return destination;
  let changed = false;
  const interests = planner.interests.map((interest) => {
    const sampleImage = goaCategorySampleImages[interest?.name];
    if (!sampleImage || (typeof interest.image === "string" && interest.image.trim())) return interest;
    changed = true;
    return { ...interest, image: sampleImage };
  });
  return changed ? { ...destination, planner: { ...planner, interests } } : destination;
}

function addGoaPricing(destination) {
  const planner = destination.planner;
  const places = (planner.places || []).map((place) => ({
    ...place,
    admissionPricing: place.admissionPricing ?? starterTicketPricing(place.entryCostPerPerson),
    activities: (place.activities || []).map((item) => ({
      ...item, pricing: item.pricing ?? starterTicketPricing(item.costPerPerson),
    })),
  }));
  const transport = (planner.transport || []).map((item) => {
    if (!goaTransportSamples[item.id] && !goaExtraScheduledTransport.some((sample) => sample.id === item.id)) return item;
    const classes = (item.classes || []).map((cls) => {
      if (cls.pricing) return cls;
      const fare = Number(cls.price);
      const back = Number(cls.returnPrice);
      return {
        ...cls,
        ...(Number.isFinite(fare) && fare > 0 ? { pricing: starterTicketPricing(fare) } : {}),
        ...(Number.isFinite(back) && back > 0 ? { returnPricing: starterTicketPricing(back) } : {}),
      };
    });
    return { ...item, classes, pricing: item.pricing ?? starterTicketPricing(item.price) };
  });
  return backfillHotelBedSamples({ ...destination, planner: { ...planner, places, transport } });
}

// One-time Goa seed cleanup used for both fresh seed data and destinations already in MongoDB.
export function normalizeGoaInventory(destination = {}) {
  // An admin saved these places. Never replace them, whatever version constant the code carries.
  if (destination?.planner?.placesEditedByAdmin === true) return destination;
  if (!isGoa(destination)) return destination;
  if (destination.planner?.goaInventoryVersion === GOA_INVENTORY_VERSION) {
    return addGoaPricing(addGoaCategorySampleImages(destination));
  }
  const planner = destination.planner || {};
  const oldPlaces = Array.isArray(planner.places) ? planner.places : [];
  const allOldActivities = oldPlaces.flatMap((place) => place.activities || []);
  const defaultAliasByInterest = {
    Beaches: "place-baga-beach",
    "Water Sports": "place-candolim-beach",
    Nightlife: "place-titos-lane",
    Relaxation: "place-dona-paula-promenade",
    Adventure: "place-dudhsagar-falls",
    Shopping: "place-anjuna-flea-market",
    Culture: "place-old-goa",
    Nature: "place-cotigao-wildlife-sanctuary",
  };
  const placeForOld = new Map();
  const normalizedPlaces = goaPlaces.map((spec) => {
    const existing = matchByName(oldPlaces, spec.aliases);
    const id = String(existing?.id || spec.id);
    const existingActivities = Array.isArray(existing?.activities) ? existing.activities : [];
    const activityTimeOffset = goaBestTimeIndex(spec.id);
    const activities = spec.activities.map(([activityId, name, interest, description, aliases = [], options = {}], activityIndex) => {
      const oldActivity = matchByName([...existingActivities, ...allOldActivities], [name, ...aliases]);
      const legacyIds = new Set(oldActivity?.legacyIds || []);
      if (oldActivity?.id && oldActivity.id !== activityId) legacyIds.add(String(oldActivity.id));
      const costPerPerson = oldActivity?.costPerPerson ?? (Number(options.cost) || 0);
      return {
        ...(oldActivity || {}),
        id: oldActivity?.id || activityId,
        name,
        description,
        interest,
        image: oldActivity?.image || "",
        costPerPerson,
        pricing: oldActivity?.pricing ?? starterTicketPricing(Number(costPerPerson) || 0),
        ...(oldActivity?.minAge === undefined && Number(options.minAge) > 0 ? { minAge: Number(options.minAge) } : {}),
        bestTimeOfDay: GOA_BEST_TIMES[(activityTimeOffset + activityIndex) % GOA_BEST_TIMES.length],
        ...(legacyIds.size ? { legacyIds: [...legacyIds] } : {}),
      };
    });
    const bestTimeOfDay = existing?.bestTimeOfDay || spec.bestTimeOfDay || "";
    const place = {
      ...(existing || {}),
      id,
      name: spec.name,
      interest: spec.interest,
      description: spec.description,
      image: existing?.image || spec.image || "",
      durationHours: Number(existing?.durationHours) >= 0.5 ? Number(existing.durationHours) : 2,
      entryCostPerPerson: Number(existing?.entryCostPerPerson) || 0,
      ...(bestTimeOfDay ? { bestTimeOfDay } : {}),
      activities,
    };
    if (existing?.legacyPlaceIds?.length) place.legacyPlaceIds = [...existing.legacyPlaceIds];
    (spec.aliases || []).forEach((name) => placeForOld.set(slug(name), place));
    return place;
  });

  // Keep old place-only selections resolvable when a duplicate or placeholder location was removed.
  oldPlaces.forEach((old) => {
    const target = placeForOld.get(slug(old.name)) || normalizedPlaces.find((place) => place.id === defaultAliasByInterest[old.interest]);
    if (!target || String(old.id || "") === target.id) return;
    target.legacyPlaceIds = [...new Set([...(target.legacyPlaceIds || []), String(old.id || "")].filter(Boolean))];
    (old.legacyPlaceIds || []).forEach((id) => {
      target.legacyPlaceIds = [...new Set([...(target.legacyPlaceIds || []), String(id)])];
    });
  });

  const interests = (Array.isArray(planner.interests) ? planner.interests : [])
    .filter((item) => !["water sports", "food"].includes(String(item.name || "").toLowerCase()))
    .map((item) => ({ ...item, image: item.image?.trim() || goaCategorySampleImages[item.name] || "" }));
  const packageKeys = Array.isArray(planner.recommendedPackage?.activities)
    ? planner.recommendedPackage.activities.map(String) : undefined;
  const goaPlannerSamples = addGoaPlannerSamples(planner);
  const normalizedPlanner = {
    ...goaPlannerSamples,
    goaInventoryVersion: GOA_INVENTORY_VERSION,
    interests,
    places: normalizedPlaces,
    ...(planner.recommendedPackage ? {
      recommendedPackage: {
        ...goaPlannerSamples.recommendedPackage,
        interests: (planner.recommendedPackage.interests || []).filter((name) => !["Water Sports", "Food"].includes(name)).length
          ? (planner.recommendedPackage.interests || []).filter((name) => !["Water Sports", "Food"].includes(name))
          : goaPlannerSamples.recommendedPackage.interests,
        ...(packageKeys?.length ? { activities: packageKeys } : {}),
      },
    } : { recommendedPackage: goaPlannerSamples.recommendedPackage }),
  };
  return addGoaPricing({ ...destination, planner: normalizedPlanner });
}

export const GOA_SEED_INTERESTS = ["Beaches", "Nightlife", "Relaxation", "Adventure", "Shopping", "Culture"];
