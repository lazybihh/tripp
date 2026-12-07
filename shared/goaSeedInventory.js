export const GOA_INVENTORY_VERSION = "goa-two-places-three-activities-v5";

const goaPlaces = [
  {
    id: "place-baga-beach",
    name: "Baga Beach",
    interest: "Beaches",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=85",
    description: "A lively North Goa shoreline beside Baga Creek.",
    aliases: ["Baga Beach"],
    activities: [
      ["activity-parasailing", "Parasailing", "Adventure", "Parasailing is offered along this beach stretch.", ["parasailing"]],
      ["activity-shoreline-walk", "Shoreline Walk", "Beaches", "Walk along the Baga shoreline and creek-side sands."],
      ["activity-beach-photography", "Beach Photography", "Beaches", "Take photos of the beach and creek-side scenery."],
    ],
  },
  {
    id: "place-candolim-beach",
    name: "Candolim Beach",
    interest: "Beaches",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85",
    description: "A long North Goa beach with a quieter shoreline and nearby Aguada landmarks.",
    aliases: ["Candolim Beach"],
    activities: [
      ["activity-jet-ski-ride", "Jet Ski Ride", "Adventure", "Jet-skiing is offered in the Candolim beach area.", ["jet-ski-ride"]],
      ["activity-dolphin-watching", "Dolphin-Watching Boat Trip", "Nature", "Join a boat trip to look for dolphins along the coast.", ["dolphin-watching-boat-trip"]],
      ["activity-candolim-beach-walk", "Shoreline Walk", "Beaches", "Take a walk along Candolim’s shoreline."],
      ["activity-banana-boat-ride", "Banana Boat Ride", "Adventure", "A banana boat ride is offered by operators along the North Goa beach stretch.", ["banana-boat-ride", "Banana Boat Ride at Calangute"]],
      ["activity-windsurfing", "Windsurfing", "Adventure", "Windsurfing sessions are offered by beach operators when conditions allow.", ["windsurfing-session", "Windsurfing Session"]],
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
      ["activity-nightlife-clubs", "Explore the Nightclubs", "Nightlife", "Visit the nightclubs along Tito’s Lane."],
      ["activity-nightlife-music", "Live Music Evening", "Nightlife", "Look for live music at the lane’s evening venues."],
      ["activity-nightlife-photo-walk", "Evening Street Photo Walk", "Nightlife", "Take an evening walk and photograph the lively street scene."],
    ],
  },
  {
    id: "place-mackies-saturday-night-market",
    name: "Mackie’s Saturday Night Market",
    interest: "Nightlife",
    bestTimeOfDay: "Evening",
    image: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=85",
    description: "A seasonal evening market by Baga Creek, known for stalls, art and music.",
    aliases: ["Nightlife spot 3", "Mackie's Saturday Night Market", "Arpora Night Market"],
    activities: [
      ["activity-night-market-stalls", "Browse Evening Stalls", "Nightlife", "Browse the market’s evening stalls."],
      ["activity-night-market-music", "Enjoy the Music", "Nightlife", "Catch the market’s live music when available."],
      ["activity-night-market-photo-walk", "Market Photo Walk", "Nightlife", "Walk through the market and photograph its evening atmosphere."],
    ],
  },
  {
    id: "place-dona-paula-promenade",
    name: "Dona Paula Promenade",
    interest: "Relaxation",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85",
    description: "A waterfront promenade overlooking the meeting of the Zuari and Mandovi rivers.",
    aliases: ["Dona Paula Promenade"],
    activities: [
      ["activity-dona-paula-walk", "Waterfront Walk", "Relaxation", "Take a relaxed walk along the waterfront."],
      ["activity-dona-paula-view", "Coastal View Stop", "Relaxation", "Pause at the promenade to enjoy the coastal view."],
      ["activity-dona-paula-photography", "Coastal Photography", "Relaxation", "Photograph the waterfront and surrounding coastline."],
    ],
  },
  {
    id: "place-mandovi-river",
    name: "Mandovi River",
    interest: "Relaxation",
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=85",
    description: "A riverfront stretch beside Panaji, with evening cruises and views of the city and Chorao Island.",
    aliases: ["Mandovi River"],
    activities: [
      ["activity-river-cruise", "Mandovi River Cruise", "Relaxation", "Take an evening cruise with riverfront and Panaji views.", ["river-cruise"]],
      ["activity-riverside-walk", "Riverside Walk", "Relaxation", "Walk along the Panaji riverfront."],
      ["activity-riverfront-photography", "Riverfront Photography", "Relaxation", "Photograph the Mandovi and Panaji waterfront."],
      ["activity-river-kayaking", "River Kayaking", "Adventure", "Kayak along accessible stretches of the Mandovi when local operators are running trips.", ["kayaking"]],
    ],
  },
  {
    id: "place-dudhsagar-falls",
    name: "Dudhsagar Falls",
    interest: "Adventure",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=85",
    description: "A four-tiered waterfall in the Bhagwan Mahavir Wildlife Sanctuary, reached by an authorized trek or permitted vehicle route.",
    aliases: ["Dudhsagar Falls"],
    activities: [
      ["activity-dudhsagar-trek", "Dudhsagar Trek", "Adventure", "Reach the falls on an authorized trek route.", ["dudhsagar-trek"]],
      ["activity-falls-view", "Waterfall View Stop", "Adventure", "Stop at the permitted viewing area to see the falls."],
      ["activity-falls-photography", "Waterfall Photography", "Adventure", "Photograph the waterfall from permitted viewing areas."],
    ],
  },
  {
    id: "place-mhadei-river",
    name: "Mhadei River",
    interest: "Adventure",
    image: "https://images.unsplash.com/photo-1437482078695-19a2d4f72275?auto=format&fit=crop&w=1200&q=85",
    description: "A river setting in Goa’s Western Ghats region, known for seasonal rafting trips.",
    aliases: ["Mhadei River"],
    activities: [
      ["activity-river-rafting", "River Rafting", "Adventure", "Rafting is offered on the river during the operating season.", ["river-rafting"]],
      ["activity-riverbank-walk", "Riverbank Walk", "Adventure", "Walk along accessible riverbank paths."],
      ["activity-river-view", "River View Stop", "Adventure", "Pause at an accessible viewpoint beside the river."],
    ],
  },
  {
    id: "place-anjuna-flea-market",
    name: "Anjuna Flea Market",
    interest: "Shopping",
    image: "https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=1200&q=85",
    description: "A Wednesday market near Anjuna Beach with clothing, jewellery, crafts and other stalls.",
    aliases: ["Anjuna Flea Market"],
    activities: [
      ["activity-anjuna-market-stalls", "Browse Market Stalls", "Shopping", "Browse the market’s clothing, jewellery and craft stalls."],
      ["activity-anjuna-market-crafts", "Look for Local Crafts", "Shopping", "Explore handmade goods and craft stalls."],
      ["activity-anjuna-market-photo-walk", "Market Photo Walk", "Shopping", "Walk through the market and photograph its colourful stalls."],
    ],
  },
  {
    id: "place-mapusa-friday-market",
    name: "Mapusa Friday Market",
    interest: "Shopping",
    image: "https://images.unsplash.com/photo-1519567241046-7f570eee3d4f?auto=format&fit=crop&w=1200&q=85",
    description: "A Friday bazaar with local produce, pantry ingredients, clothing and jewellery stalls.",
    aliases: ["Mapusa Friday Market"],
    activities: [
      ["activity-mapusa-produce", "Browse Local Produce", "Shopping", "Explore stalls selling local fruit and vegetables."],
      ["activity-mapusa-bazaar", "Explore the Bazaar", "Shopping", "Browse the market’s clothing, jewellery and household stalls."],
      ["activity-mapusa-photo-walk", "Market Photo Walk", "Shopping", "Walk through the bazaar and photograph its market scene."],
    ],
  },
  {
    id: "place-old-goa",
    name: "Old Goa",
    interest: "Culture",
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=85",
    description: "Goa’s historic former capital, home to the UNESCO-listed Churches and Convents of Goa.",
    aliases: ["Old Goa"],
    activities: [
      ["activity-bom-jesus-visit", "Visit the Basilica of Bom Jesus", "Culture", "Visit the Church of Bom Jesus, part of the Old Goa World Heritage property."],
      ["activity-se-cathedral-visit", "Visit Sé Cathedral", "Culture", "Explore the historic Sé Cathedral in Old Goa."],
      ["activity-old-goa-heritage-walk", "Churches and Convents Walk", "Culture", "Walk among Old Goa’s historic church and convent landmarks."],
    ],
  },
  {
    id: "place-fort-aguada",
    name: "Fort Aguada",
    interest: "Culture",
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=85",
    description: "A preserved Portuguese-era fort on the Sinquerim headland, with a lighthouse and coastal viewpoints.",
    aliases: ["Fort Aguada"],
    activities: [
      ["activity-fort-ramparts-walk", "Fort Ramparts Walk", "Culture", "Walk around the accessible fort ramparts."],
      ["activity-aguada-lighthouse-view", "Lighthouse Viewpoint", "Culture", "Visit the public lighthouse viewpoint when it is open."],
      ["activity-aguada-coast-photo", "Coastal View Photography", "Culture", "Photograph the coastline from permitted viewpoints."],
    ],
  },
  {
    id: "place-grande-island",
    name: "Grande Island",
    interest: "Nature",
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=85",
    description: "An island off Goa’s coast visited on boat excursions for marine scenery and shoreline views.",
    aliases: ["Grande Island"],
    activities: [
      ["activity-scuba-diving", "Scuba Diving", "Adventure", "Guided scuba trips are offered around the island when conditions allow.", ["scuba-diving"]],
      ["activity-snorkelling", "Snorkelling", "Nature", "Snorkelling is offered on suitable boat trips and sea conditions.", ["snorkelling"]],
      ["activity-island-photography", "Island and Sea Photography", "Nature", "Photograph the island and surrounding sea from permitted areas."],
    ],
  },
  {
    id: "place-cotigao-wildlife-sanctuary",
    name: "Cotigao Wildlife Sanctuary",
    interest: "Nature",
    image: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85",
    description: "A South Goa forest sanctuary with birdlife, streams and a tree-top observation deck.",
    aliases: ["Cotigao Wildlife Sanctuary", "Cotigao Wildlife Sanctuary"],
    activities: [
      ["activity-cotigao-nature-trail", "Forest Nature Trail", "Nature", "Follow an accessible trail through the sanctuary’s forest landscape."],
      ["activity-cotigao-birdwatching", "Birdwatching", "Nature", "Look for birds from permitted trails and observation points."],
      ["activity-cotigao-observation-deck", "Tree-Top Observation Deck", "Nature", "Visit the sanctuary’s tree-top observation deck when open."],
    ],
  },
];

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
const goaStaySamples = {
  "hotel-goa-comfort-stay-1": {
    rooms: [
      { id: "goa-comfort-standard", label: "Standard double", capacity: 2, pricePerRoomPerNight: 5000, available: true },
      { id: "goa-comfort-family", label: "Family room", capacity: 4, pricePerRoomPerNight: 8500, available: true },
    ],
    mealPlan: "Breakfast",
    inclusions: ["Breakfast for registered guests", "Air conditioning", "Wi-Fi", "Swimming pool access"],
    foodMenu: [
      { id: "goa-comfort-breakfast-veg", name: "Goan vegetarian breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-comfort-breakfast-local", name: "Local breakfast platter", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-comfort-lunch-veg", name: "Vegetarian thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 350 },
      { id: "goa-comfort-lunch-fish", name: "Goan fish thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 500 },
    ],
  },
  "hotel-palm-breeze-resort-2": {
    rooms: [
      { id: "goa-palm-standard", label: "Garden double", capacity: 2, pricePerRoomPerNight: 7000, available: true },
      { id: "goa-palm-family", label: "Family suite", capacity: 4, pricePerRoomPerNight: 11800, available: true },
    ],
    mealPlan: "Breakfast",
    inclusions: ["Breakfast", "Pool access", "Wi-Fi", "Garden seating"],
    foodMenu: [
      { id: "goa-palm-breakfast", name: "Resort breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-palm-lunch-veg", name: "Vegetarian lunch plate", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 400 },
      { id: "goa-palm-lunch-seafood", name: "Goan seafood lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 650 },
    ],
  },
  "hotel-coconut-grove-retreat-3": {
    rooms: [
      { id: "goa-coconut-cottage", label: "Garden cottage", capacity: 2, pricePerRoomPerNight: 9000, available: true },
      { id: "goa-coconut-family", label: "Family cottage", capacity: 4, pricePerRoomPerNight: 15000, available: true },
    ],
    mealPlan: "Half board",
    inclusions: ["Breakfast and dinner", "Wi-Fi", "Pool access", "Beach shuttle"],
    foodMenu: [
      { id: "goa-coconut-breakfast", name: "Cottage breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-coconut-lunch-veg", name: "Vegetarian lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 450 },
      { id: "goa-coconut-lunch-fish", name: "Fish curry lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 650 },
    ],
  },
  "hotel-luxury-bay-resort-4": {
    rooms: [
      { id: "goa-bay-deluxe", label: "Bay-view deluxe", capacity: 2, pricePerRoomPerNight: 15000, available: true },
      { id: "goa-bay-suite", label: "Family bay suite", capacity: 4, pricePerRoomPerNight: 25000, available: true },
    ],
    mealPlan: "Breakfast",
    inclusions: ["Breakfast", "Sea-view balcony", "Pool and fitness access", "Wi-Fi"],
    foodMenu: [
      { id: "goa-bay-breakfast", name: "Resort breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-bay-lunch", name: "Chef's Goan lunch", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 900 },
    ],
  },
  "hotel-sea-pearl-boutique-resort-5": {
    rooms: [
      { id: "goa-sea-pearl-room", label: "Boutique sea-view room", capacity: 2, pricePerRoomPerNight: 18000, available: true },
      { id: "goa-sea-pearl-suite", label: "Sea-view suite", capacity: 4, pricePerRoomPerNight: 30000, available: true },
    ],
    mealPlan: "Full board",
    inclusions: ["Breakfast, lunch and dinner", "Sea-view balcony", "Pool access", "Wi-Fi"],
    foodMenu: [
      { id: "goa-sea-pearl-breakfast", name: "Boutique breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-sea-pearl-lunch", name: "Coastal lunch plate", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 0 },
    ],
  },
  "hotel-goa-backpackers-hostel": {
    rooms: [
      { id: "goa-hostel-dorm", label: "Shared dorm room", capacity: 2, pricePerRoomPerNight: 1800, available: true },
      { id: "goa-hostel-private", label: "Private double room", capacity: 2, pricePerRoomPerNight: 2200, available: true },
    ],
    mealPlan: "Room only",
    inclusions: ["Shared lounge", "Wi-Fi", "Lockable storage", "Common kitchen"],
    foodMenu: [
      { id: "goa-hostel-breakfast", name: "Simple breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 180 },
      { id: "goa-hostel-breakfast-goan", name: "Goan breakfast plate", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 260 },
    ],
  },
  "hotel-fontainhas-heritage-inn": {
    rooms: [
      { id: "goa-fontainhas-classic", label: "Heritage double", capacity: 2, pricePerRoomPerNight: 4400, available: true },
      { id: "goa-fontainhas-family", label: "Family heritage room", capacity: 4, pricePerRoomPerNight: 7600, available: true },
    ],
    mealPlan: "Breakfast",
    inclusions: ["Breakfast", "Heritage courtyard", "Wi-Fi", "Air conditioning"],
    foodMenu: [
      { id: "goa-fontainhas-breakfast", name: "Continental breakfast", category: "Breakfast", mode: "pick-one", pricePerPersonPerDay: 0 },
      { id: "goa-fontainhas-lunch", name: "Panjim lunch thali", category: "Lunch", mode: "pick-one", pricePerPersonPerDay: 400 },
    ],
  },
  "hotel-palmside-family-villa": {
    rooms: [
      { id: "goa-villa-two-bedroom", label: "Two-bedroom villa", capacity: 4, pricePerRoomPerNight: 20800, available: true },
      { id: "goa-villa-three-bedroom", label: "Three-bedroom villa", capacity: 4, pricePerRoomPerNight: 28000, available: true },
    ],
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
  timeOfDay: "morning",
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
      ...hotel,
      rooms,
      mealPlan: isBlank(hotel.mealPlan) ? sample.mealPlan : hotel.mealPlan,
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

const slug = (value) => String(value || "").toLowerCase().trim()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const matchByName = (rows, names) => rows.find((row) => names.some((name) => slug(row?.name) === slug(name)));
const isGoa = (destination) => [destination?.id, destination?.slug, destination?.name]
  .some((value) => slug(value) === "goa");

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

// One-time Goa seed cleanup used for both fresh seed data and destinations already in MongoDB.
export function normalizeGoaInventory(destination = {}) {
  if (!isGoa(destination)) return destination;
  if (destination.planner?.goaInventoryVersion === GOA_INVENTORY_VERSION) {
    return addGoaCategorySampleImages(destination);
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
    const activities = spec.activities.map(([activityId, name, interest, description, aliases = []]) => {
      const oldActivity = matchByName([...existingActivities, ...allOldActivities], [name, ...aliases]);
      const legacyIds = new Set(oldActivity?.legacyIds || []);
      if (oldActivity?.id && oldActivity.id !== activityId) legacyIds.add(String(oldActivity.id));
      return {
        ...(oldActivity || {}),
        id: oldActivity?.id || activityId,
        name,
        description,
        interest,
        image: oldActivity?.image || "",
        costPerPerson: Number(oldActivity?.costPerPerson) > 0 ? Number(oldActivity.costPerPerson) : 1000,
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
  return { ...destination, planner: normalizedPlanner };
}

export const GOA_SEED_INTERESTS = ["Beaches", "Nightlife", "Relaxation", "Adventure", "Shopping", "Culture", "Nature"];
