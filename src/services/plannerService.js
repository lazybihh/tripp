// TRIP PLANNER: rules, pricing, schedule generation, default planner inventory, and trip snapshot helpers.
// Planner rules, trip pricing, hotel options, and transport options.
import { foodSelectionsWithDefaults, optionalNumber, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { migratePlaces } from "../../shared/migratePlaces.js";

// Hotel star ratings, transport ticket classes, and planner defaults.

export const STAR_LEVELS = [1, 2, 3, 4, 5];
export const starLabel = (stars) => `${stars} Star`;
const DEFAULT_ACTIVITY_ENTRY_COST = 1000;
const MAX_CUSTOM_TRIP_DAYS = 365;
const MAX_CUSTOM_TRAVELLERS = 100;

export const PROPERTY_TYPES = ["Hotel", "Hostel", "Resort", "Villa"];
export const TRANSPORT_MODES = ["Flight", "Train", "Bus", "Car", "Bike", "Local"];

// Meal plans keep their saved values; each plan has a veg and a non-veg price per person per day.
export const MEAL_PLANS = ["Room only", "Breakfast", "Half board", "Full board"];
export const DIET_TYPES = ["veg", "nonveg"];
// Suggested "what the plan covers" text, editable per hotel.
export const DEFAULT_MEALS_COVERED = {
  "Room only": "",
  Breakfast: "Breakfast",
  "Half board": "Breakfast and dinner",
  "Full board": "Breakfast, lunch and dinner",
};
// Placeholder prices per plan, used until a hotel sets its own. Room only has no meal price.
export const DEFAULT_MEAL_PRICES = {
  Breakfast: { veg: 150, nonVeg: 250 },
  "Half board": { veg: 450, nonVeg: 650 },
  "Full board": { veg: 750, nonVeg: 1000 },
};
// Minutes to budget around a real ticket, per transport mode. A destination can add extra
// transfer minutes on top (planner.schedule.timing.extraTransferMinutes) for remote places.
export const DEFAULT_TRANSPORT_BUFFERS = {
  Flight: { toHotel: 60, toStation: 90, safety: 90 },
  Train: { toHotel: 30, toStation: 30, safety: 45 },
  Bus: { toHotel: 20, toStation: 20, safety: 30 },
  Car: { toHotel: 30, toStation: 20, safety: 30 },
  Bike: { toHotel: 15, toStation: 15, safety: 20 },
  Local: { toHotel: 15, toStation: 15, safety: 15 },
  Other: { toHotel: 45, toStation: 45, safety: 45 },
};
export const DEFAULT_TIME_SLOTS = [
  { id: "morning", label: "Morning", startHour: 8, enabled: true, day1Mode: "activities", day1Start: "03:00 PM", arrivesAt: "02:00 PM" },
  { id: "afternoon", label: "Afternoon", startHour: 13, enabled: true, day1Mode: "checkInOnly", day1Start: "10:00 AM", arrivesAt: "05:00 PM" },
  { id: "evening", label: "Evening", startHour: 18, enabled: true, day1Mode: "checkInOnly", day1Start: "10:00 AM", arrivesAt: "09:00 PM" },
  { id: "night", label: "Night", startHour: 21, enabled: true, day1Mode: "activities", day1Start: "10:00 AM", arrivesAt: "07:00 AM" },
];
export const DEFAULT_TRAVEL_TYPES = [
  { name: "Solo", allowsKids: false, minAdults: 1, maxAdults: 1 },
  { name: "Couple", allowsKids: false, minAdults: 2, maxAdults: 6 },
  { name: "Family", allowsKids: true, minAdults: 1, maxAdults: 10 },
  { name: "Friends", allowsKids: true, minAdults: 1, maxAdults: 10 },
];
export const DEFAULT_KID_AGE_BANDS = [
  { label: "Under 5", minAge: 0, maxAge: 4, factor: 0 },
  { label: "5 to 11", minAge: 5, maxAge: 11, factor: 0.5 },
  { label: "12 to 17", minAge: 12, maxAge: 17, factor: 0.75 },
];
export const DEFAULT_PLANNER_MESSAGES = {
  kidsType: "Kids can travel with Family or Friends.",
  typeSwitch: "Travel type changed to Family so kids can travel.",
  overBudget: "This trip does not fit the selected budget. Choose a lower-cost stay or transport, or select a higher budget.",
};
export const DEFAULT_PICKUP_CITIES = [
  { id: "delhi", name: "Delhi", state: "Delhi" },
  { id: "mumbai", name: "Mumbai", state: "Maharashtra" },
  { id: "bengaluru", name: "Bengaluru", state: "Karnataka" },
  { id: "chennai", name: "Chennai", state: "Tamil Nadu" },
  { id: "hyderabad", name: "Hyderabad", state: "Telangana" },
  { id: "kolkata", name: "Kolkata", state: "West Bengal" },
  { id: "pune", "name": "Pune", state: "Maharashtra" },
  { id: "ahmedabad", name: "Ahmedabad", state: "Gujarat" },
  { id: "jaipur", name: "Jaipur", state: "Rajasthan" },
  { id: "chandigarh", name: "Chandigarh", state: "Chandigarh" },
];

// Suggested ticket classes per transport mode (the admin can type any other name).
export const TRANSPORT_CLASS_PRESETS = {
  Train: ["AC First Class (1A)", "AC 2-Tier (2A)", "AC 3-Tier (3A)", "Sleeper (SL)", "Non-AC Seater (2S)", "Chair Car (CC)"],
  Flight: ["Economy", "Premium Economy", "Business", "First Class"],
  Bus: ["AC Sleeper", "Non-AC Sleeper", "AC Seater", "Non-AC Seater"],
  Car: ["Hatchback (AC)", "Sedan (AC)", "SUV (AC)", "Tempo Traveller", "Non-AC Car"],
  Bike: ["Scooter", "Bike (Standard)", "Bike (Premium)"],
  Local: ["Auto Rickshaw", "Local Taxi", "Local Bus", "Ferry"],
};

export const parseStayStars = (stay) => {
  const match = /^([1-5])\s*star$/i.exec(String(stay || "").trim());
  return match ? Number(match[1]) : null;
};

// Stars of a hotel. Older saved hotels have no `stars`, so it comes from the rating.
export function hotelStars(hotel) {
  const stars = Number(hotel?.stars);
  if (Number.isInteger(stars) && stars >= 1 && stars <= 5) return stars;
  const rating = Number(hotel?.rating);
  if (Number.isFinite(rating) && rating > 0) return Math.min(5, Math.max(1, Math.round(rating)));
  return 3;
}

// Does the hotel belong to the chosen stay ("3 Star", or an old type such as "Resort")?
export function hotelMatchesStay(hotel, stay) {
  const wanted = parseStayStars(stay);
  if (wanted !== null) return hotelStars(hotel) === wanted;
  return hotel?.type === stay;
}

// Main image first, then the gallery, without empties or duplicates.
export function hotelImages(hotel) {
  const all = [hotel?.image, ...(Array.isArray(hotel?.images) ? hotel.images : [])];
  return [...new Set(all.filter((src) => typeof src === "string" && src.trim()))];
}

// One row per bookable choice: every ticket class of a transport item,
// or the item itself when it has no classes (older data).
export function transportOptions(item) {
  const classes = Array.isArray(item?.classes) ? item.classes : [];
  if (!classes.length) return [{ ...item, itemId: item?.id, classId: "", className: "" }];
  return classes.map((cls) => ({
    ...item,
    itemId: item.id,
    classId: cls.id,
    className: cls.name,
    price: cls.price,
    priceType: cls.priceType || item.priceType,
    returnPrice: optionalNumber(cls.returnPrice),
  }));
}

export const transportOptionKey = (option) => `${option.itemId}::${option.classId || ""}`;

export function transportForPickup(transports = [], pickupCityId = "", ownTransport = false) {
  const list = (Array.isArray(transports) ? transports : []).filter((item) => item && item.active !== false);
  if (ownTransport) return list.filter((item) => !item.pickupId);
  if (!pickupCityId) return list;
  return list.filter((item) => !item.pickupId || item.pickupId === pickupCityId);
}

export function formatCsvCell(value) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text.trimStart()) ? `'${text}` : text;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function canEditPickup(booking, rules = DEFAULT_PLANNER_RULES, now = new Date()) {
  if (!booking || booking.pickup?.ownTransport || booking.status === "Cancelled" || booking.isActive === false) {
    return { ok: false, message: "Contact support to change pickup details." };
  }
  const hasDoor = Boolean(
    booking.pickupAddress?.line ||
    booking.pickup?.address?.line ||
    booking.outbound?.pickupType === "door" ||
    booking.return?.pickupType === "door"
  );
  if (!hasDoor) {
    return { ok: false, message: "Pickup address is not required for this booking." };
  }
  if (booking.pickupConfirmed) {
    return { ok: false, message: "Contact support to change pickup details." };
  }
  const dateStr = String(booking.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { ok: false, message: "Contact support to change pickup details." };
  }
  const tripStartKolkataMs = new Date(`${dateStr}T00:00:00+05:30`).getTime();
  if (!Number.isFinite(tripStartKolkataMs)) {
    return { ok: false, message: "Contact support to change pickup details." };
  }
  const daysBefore = Math.max(0, Number(withDefaults(rules).pickupEditDaysBefore ?? 2));
  const cutoffMs = tripStartKolkataMs - daysBefore * 86_400_000;
  const current = now instanceof Date ? now : new Date(now);
  if (current.getTime() >= cutoffMs) {
    return { ok: false, message: "Contact support to change pickup details." };
  }
  return { ok: true };
}


// Pure trip-planner calculations shared by frontend and backend. Accepts CLEAN input only:
// callers (frontend lenient wrapper, backend strict wrapper) decide what to do with missing/invalid `days` first.
export const DEFAULT_PLANNER_RULES = {
  budgetTiers: [
    { label: "Under ₹10,000", min: 0, max: 10000 },
    { label: "₹10,000 – ₹25,000", min: 10000, max: 25000 },
    { label: "₹25,000 – ₹50,000", min: 25000, max: 50000 },
    { label: "₹50,000 – ₹1,00,000", min: 50000, max: 100000 },
    { label: "₹1,00,000 – ₹2,00,000", min: 100000, max: 200000 },
    { label: "₹2,00,000+", min: 200000, max: null },
  ],
  foodPerPersonPerDay: 600,
  mealPrices: DEFAULT_MEAL_PRICES,
  minDaysAhead: 2,
  maxAdvanceDays: 730,
  maxTravellers: 10,
  timeSlots: DEFAULT_TIME_SLOTS,
  transportBuffers: DEFAULT_TRANSPORT_BUFFERS,
  travelTypes: DEFAULT_TRAVEL_TYPES,
  maxKids: 6,
  kidAgeBands: DEFAULT_KID_AGE_BANDS,
  plannerMessages: DEFAULT_PLANNER_MESSAGES,
  pickupCities: DEFAULT_PICKUP_CITIES,
  pickupEditDaysBefore: 2,
};

// One buffer row per transport mode, missing minutes taken from the default for that mode.
export function mergeTransportBuffers(saved) {
  return Object.fromEntries(Object.entries(DEFAULT_TRANSPORT_BUFFERS).map(([mode, defaults]) => {
    const row = saved?.[mode] || {};
    const pick = (key) => (Number.isFinite(Number(row[key])) && Number(row[key]) >= 0
      ? Math.round(Number(row[key])) : defaults[key]);
    return [mode, { toHotel: pick("toHotel"), toStation: pick("toStation"), safety: pick("safety") }];
  }));
}

// Transfer and safety minutes for a ticket mode; unknown or missing modes use Other.
export function transportBuffersFor(mode, rules) {
  const buffers = mergeTransportBuffers(rules?.transportBuffers);
  return buffers[mode] || buffers.Other;
}

// Fills every missing rule with its default (frontend name: mergePlannerRules).
export function withDefaults(rules = {}) {
  return {
    ...DEFAULT_PLANNER_RULES,
    ...rules,
    budgetTiers: Array.isArray(rules?.budgetTiers)
      ? rules.budgetTiers.map((tier) => ({ ...tier }))
      : DEFAULT_PLANNER_RULES.budgetTiers.map((tier) => ({ ...tier })),
    timeSlots: Array.isArray(rules?.timeSlots)
      ? rules.timeSlots.map((slot) => ({
          ...(DEFAULT_PLANNER_RULES.timeSlots.find((item) => item.id === slot.id) || {}),
          ...slot,
        }))
      : DEFAULT_PLANNER_RULES.timeSlots.map((slot) => ({ ...slot })),
    travelTypes: Array.isArray(rules?.travelTypes)
      ? rules.travelTypes.map((type) => {
          const defaults = DEFAULT_PLANNER_RULES.travelTypes.find((item) => item.name === type.name) || {};
          const isLegacyCoupleDefault = type.name === "Couple" &&
            Number(type.minAdults) === 2 && Number(type.maxAdults) === 2;
          return {
            ...defaults,
            ...type,
            ...(isLegacyCoupleDefault ? { maxAdults: defaults.maxAdults } : {}),
          };
        })
      : DEFAULT_PLANNER_RULES.travelTypes.map((type) => ({ ...type })),
    kidAgeBands: Array.isArray(rules?.kidAgeBands)
      ? rules.kidAgeBands.map((band, index) => ({
          ...(DEFAULT_PLANNER_RULES.kidAgeBands[index] || {}),
          ...band,
        }))
      : DEFAULT_PLANNER_RULES.kidAgeBands.map((band) => ({ ...band })),
    plannerMessages: {
      ...DEFAULT_PLANNER_MESSAGES,
      ...(rules?.plannerMessages || {}),
    },
    transportBuffers: mergeTransportBuffers(rules?.transportBuffers),
    mealPrices: MEAL_PLANS.filter((plan) => plan !== "Room only").reduce((prices, plan) => {
      const saved = rules?.mealPrices?.[plan] || {};
      const defaults = DEFAULT_MEAL_PRICES[plan] || { veg: 0, nonVeg: 0 };
      prices[plan] = {
        veg: Math.max(0, optionalNumber(saved.veg) ?? defaults.veg),
        nonVeg: Math.max(0, optionalNumber(saved.nonVeg) ?? defaults.nonVeg),
      };
      return prices;
    }, {}),
    pickupCities: Array.isArray(rules?.pickupCities)
      ? rules.pickupCities
          .filter((city) => city && typeof city.id === "string" && city.id.trim() && typeof city.name === "string" && city.name.trim())
          .map((city) => ({
            id: city.id.trim(),
            name: city.name.trim(),
            state: typeof city.state === "string" ? city.state.trim() : "",
          }))
      : DEFAULT_PLANNER_RULES.pickupCities.map((city) => ({ ...city })),
    pickupEditDaysBefore: Number.isInteger(Number(rules?.pickupEditDaysBefore)) && Number(rules.pickupEditDaysBefore) >= 0
      ? Number(rules.pickupEditDaysBefore)
      : DEFAULT_PLANNER_RULES.pickupEditDaysBefore,
  };
}

export const plannerFor = (destination) => destination?.planner || {};
const tierFor = (label, rules) => withDefaults(rules).budgetTiers.find((tier) => tier.label === label);
export const capValue = (tier) => tier?.max == null ? Infinity : Number(tier.max);

export function getBudgetTierForCost(cost, preferredBudget, rules = DEFAULT_PLANNER_RULES) {
  void preferredBudget;
  const tiers = withDefaults(rules).budgetTiers;
  if (!tiers.length) return "";

  const amount = Number.isFinite(Number(cost)) ? Number(cost) : 0;
  const matchingTier = tiers.find((tier) =>
    Number(tier.min || 0) <= amount && capValue(tier) >= amount
  );
  if (matchingTier) return matchingTier.label;
  return tiers.find((tier) => capValue(tier) >= amount)?.label || tiers[tiers.length - 1].label;
}

export function getPartyUnits(selection = {}, rules = DEFAULT_PLANNER_RULES) {
  const settings = withDefaults(rules);
  const adults = Number(selection.adults ?? selection.travellers ?? 1);
  const kids = Number(selection.kids ?? 0);
  const kidAges = Array.isArray(selection.kidAges) ? selection.kidAges : [];
  if (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(kids) || kids < 0 ||
    kidAges.length !== kids) return null;
  const kidUnits = kidAges.reduce((sum, age) => {
    const band = settings.kidAgeBands.find((item) =>
      age !== null && age !== undefined &&
      !(typeof age === "string" && !age.trim()) &&
      Number.isInteger(Number(age)) &&
      Number(age) >= item.minAge &&
      Number(age) <= item.maxAge
    );
    return sum + (band ? Number(band.factor) : NaN);
  }, 0);
  if (!Number.isFinite(kidUnits)) return null;
  return {
    adults, kids, kidAges,
    travellers: adults + kids,
    adultUnits: adults,
    kidUnits,
    totalUnits: adults + kidUnits,
    countedGuests: adults + kidAges.reduce((count, age) => {
      const band = settings.kidAgeBands.find((item) => Number(age) >= item.minAge && Number(age) <= item.maxAge);
      return count + (band && Number(band.factor) > 0 ? 1 : 0);
    }, 0),
  };
}

export function normalizeTripParty(trip = {}, rules = DEFAULT_PLANNER_RULES, {
  allowIncompleteAges = false,
  requireTime = false,
} = {}) {
  void requireTime;
  const settings = withDefaults(rules);
  const legacyParty = trip.adults === undefined && trip.kids === undefined &&
    trip.kidAges === undefined;
  const adults = Number(trip.adults ?? trip.travellers ?? 1);
  const kids = Number(trip.kids ?? 0);
  const kidAges = Array.isArray(trip.kidAges) ? trip.kidAges : [];
  const defaultName = kids > 0 ? "Family" : adults === 1 ? "Solo" : adults === 2 ? "Couple" : "Family";
  const defaultType = settings.travelTypes.find((item) =>
    item.name.toLowerCase() === defaultName.toLowerCase() && (!kids || item.allowsKids)
  ) || settings.travelTypes.find((item) => !kids || item.allowsKids);
  const travelType = trip.travelType || defaultType?.name ||
    settings.travelTypes[0]?.name;
  const type = settings.travelTypes.find((item) => item.name === travelType);
  if (!type) return { ok: false, message: "Choose a supported travel type." };
  if (!Number.isInteger(adults) || adults < 1 || adults > MAX_CUSTOM_TRAVELLERS) {
    return { ok: false, message: `Choose between 1 and ${MAX_CUSTOM_TRAVELLERS} adults.` };
  }
  if (!Number.isInteger(kids) || kids < 0 || kids > MAX_CUSTOM_TRAVELLERS) {
    return { ok: false, message: `A trip can have at most ${MAX_CUSTOM_TRAVELLERS} kids.` };
  }
  if (kids > 0 && !type.allowsKids) {
    return { ok: false, message: settings.plannerMessages.kidsType };
  }
  if (kidAges.length > kids || (!allowIncompleteAges && kidAges.length !== kids)) {
    return { ok: false, message: "Choose an age for every kid." };
  }
  if (kidAges.some((age) => !settings.kidAgeBands.some((band) =>
    age !== null && age !== undefined &&
    !(typeof age === "string" && !age.trim()) &&
    Number.isInteger(Number(age)) && Number(age) >= band.minAge && Number(age) <= band.maxAge
  ) && !(allowIncompleteAges &&
    (age === null || age === undefined || (typeof age === "string" && !age.trim()))))) {
    return { ok: false, message: "Choose an age within the configured kid age bands." };
  }
  const travellers = adults + kids;
  if (!legacyParty && trip.travellers !== undefined && Number(trip.travellers) !== travellers) {
    return { ok: false, message: "Traveller count must equal adults plus kids." };
  }
  const firstSlot = settings.timeSlots.find((slot) => slot.enabled);
  const timeOfDay = firstSlot?.id || "";
  return {
    ok: true,
    party: { adults, kids, kidAges, travellers, travelType, timeOfDay },
  };
}

function findHotel(destination, selection) {
  const hotels = Array.isArray(plannerFor(destination).hotels) ? plannerFor(destination).hotels : [];
  const selected = selection?.hotel;
  if (selected) {
    const hotel = hotels.find((item) =>
      item.id === selected || item.name === selected ||
      item.id === selected.id || item.name === selected.name
    );
    if (hotel) return hotel;
  }
  const byType = hotels.filter((hotel) => hotelMatchesStay(hotel, selection?.stay));
  return (byType.length ? byType : hotels).reduce((cheapest, hotel) =>
    !cheapest ||
    (optionalNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight) ?? Infinity) <
      (optionalNumber(cheapest.pricePerPersonPerDay ?? cheapest.pricePerNight) ?? Infinity)
      ? hotel
      : cheapest, null);
}

function transportCost(mode, units) {
  return (optionalNumber(mode.price) ?? 0) * units;
}

function hotelRoomTypes(hotel) {
  if (Array.isArray(hotel?.rooms) && hotel.rooms.length) return hotel.rooms.filter((room) => room.available !== false);
  const legacyPrice = optionalNumber(hotel?.pricePerPersonPerDay ?? hotel?.pricePerNight);
  return Number.isFinite(legacyPrice) && legacyPrice >= 0
    ? [{ id: "legacy-room", label: "Standard room", capacity: 2, pricePerRoomPerNight: legacyPrice * 2, available: true }]
    : [];
}

export const getHotelRoomTypes = hotelRoomTypes;

function selectedRoom(hotel, selection) {
  const rooms = hotelRoomTypes(hotel);
  return rooms.find((room) => room.id === selection?.roomTypeId) || rooms[0] || null;
}

function selectedTransportLeg(destination, selection, direction, units) {
  const raw = Array.isArray(plannerFor(destination).transport) ? plannerFor(destination).transport : [];
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const transports = transportForPickup(raw, selection?.pickup?.cityId, ownTransport)
    .filter((item) => !item.direction || item.direction === "both" || item.direction === direction);
  const requestedLeg = selection?.[direction === "checkin" ? "outbound" : "return"];
  const wanted = requestedLeg?.transportOption || (direction === "checkin" ? selection?.transportOption : "");
  if (ownTransport && !wanted && !(direction === "checkout" && (selection?.outbound?.transportOption || selection?.transportOption))) {
    return null;
  }
  const options = transports.flatMap(transportOptions);
  const exact = wanted ? options.find((option) => transportOptionKey(option) === wanted) : null;
  if (exact) return exact;
  if (direction === "checkout" && !wanted) {
    const outboundKey = selection?.outbound?.transportOption || selection?.transportOption;
    const sameAsOutbound = outboundKey ? options.find((option) => transportOptionKey(option) === outboundKey) : null;
    if (sameAsOutbound) return sameAsOutbound;
  }
  return options.reduce((cheapest, option) =>
    !cheapest || transportCost(option, units) < transportCost(cheapest, units) ? option : cheapest, null);
}

/* ---------------- MEALS ---------------- */

// The hotel's meal plan, falling back to Room only for older saved hotels.
export const mealPlanOf = (hotel) =>
  MEAL_PLANS.includes(hotel?.mealPlan) ? hotel.mealPlan : "Room only";

export const mealsCoveredOf = (hotel) => {
  const saved = typeof hotel?.mealsCovered === "string" ? hotel.mealsCovered.trim() : "";
  return saved || DEFAULT_MEALS_COVERED[mealPlanOf(hotel)] || "";
};

const isNonVegText = (text) =>
  /non[\s-]?veg|chicken|mutton|fish|egg|meat|seafood|prawn/.test(text);
const isVegText = (text) => !isNonVegText(text) && /veg|vegetarian/.test(text);

// Which old food-menu items belong to a plan's meals (Breakfast covers breakfast only, etc.).
const MEAL_PLAN_FOOD = {
  Breakfast: /breakfast|morning/,
  "Half board": /breakfast|morning|dinner|supper|evening/,
  "Full board": /breakfast|morning|lunch|afternoon|dinner|supper|evening/,
};

const foodItemText = (item) => `${item?.name || ""} ${item?.category || ""}`.toLowerCase();

// The old items that belong to the hotel's meal plan (falling back to the whole menu).
export function legacyFoodItemsForPlan(hotel) {
  const menu = Array.isArray(hotel?.foodMenu) ? hotel.foodMenu : [];
  if (!menu.length) return [];
  const keyword = MEAL_PLAN_FOOD[mealPlanOf(hotel)];
  const relevant = keyword ? menu.filter((item) => keyword.test(foodItemText(item))) : [];
  return relevant.length ? relevant : menu;
}

// Old hotels stored paid food items. Read a veg / non-veg price from them so saved
// hotels keep pricing until the one-off migration fills the new fields.
function legacyMealPrice(hotel, diet) {
  const match = legacyFoodItemsForPlan(hotel).find((item) =>
    diet === "nonVeg" ? isNonVegText(foodItemText(item)) : isVegText(foodItemText(item)));
  return optionalNumber(match?.pricePerPersonPerDay);
}

// The default price for a plan and diet from the planner rules.
export function defaultMealPrice(plan, diet, rules = DEFAULT_PLANNER_RULES) {
  const prices = withDefaults(rules).mealPrices?.[plan];
  if (!prices) return undefined;
  return optionalNumber(diet === "nonveg" ? prices.nonVeg : prices.veg);
}

// The price actually used for a hotel: its own field, else a legacy menu price, else the rule default.
// A blank field means "use the default"; an explicit 0 (free or included) is respected.
export function resolveMealPrices(hotel, rules = DEFAULT_PLANNER_RULES) {
  const plan = mealPlanOf(hotel);
  if (plan === "Room only") return null;
  const priceFor = (field, diet, legacyDiet) => {
    const own = optionalNumber(hotel?.[field]);
    if (own !== undefined) return own;
    const legacy = legacyMealPrice(hotel, legacyDiet);
    if (legacy !== undefined) return legacy;
    return defaultMealPrice(plan, diet, rules) ?? 0;
  };
  return {
    veg: Math.max(0, priceFor("vegPricePerPersonPerDay", "veg", "veg")),
    nonVeg: Math.max(0, priceFor("nonVegPricePerPersonPerDay", "nonveg", "nonVeg")),
  };
}

// The two stable food items saved in trip.foodSelections for a hotel (veg, then non-veg).
export function hotelMealMenu(hotel, rules = DEFAULT_PLANNER_RULES) {
  const prices = resolveMealPrices(hotel, rules);
  if (!prices || !hotel?.id) return [];
  const base = String(hotel.id);
  return [
    { id: `${base}-veg`, name: "Veg", category: "Diet", mode: "pick-one", diet: "veg", pricePerPersonPerDay: prices.veg },
    { id: `${base}-nonveg`, name: "Non-veg", category: "Diet", mode: "pick-one", diet: "nonveg", pricePerPersonPerDay: prices.nonVeg },
  ];
}

// Which diet a saved selection is on (Veg is the default).
export function dietForFoodSelections(hotel, foodSelections = []) {
  const menu = hotelMealMenu(hotel);
  return menu.find((item) => item.diet === "nonveg" && foodSelections.includes(item.id))
    ? "nonveg"
    : "veg";
}

export function getDefaultFoodSelections(menu = []) {
  return foodSelectionsWithDefaults(menu);
}

// Display names for saved food selections: the generated Veg / Non-veg item first,
// then any legacy food-menu item with that id (older bookings).
export function foodSelectionNames(hotel, foodSelections = [], rules = DEFAULT_PLANNER_RULES) {
  const menu = [...hotelMealMenu(hotel, rules), ...(Array.isArray(hotel?.foodMenu) ? hotel.foodMenu : [])];
  return (Array.isArray(foodSelections) ? foodSelections : [])
    .map((id) => menu.find((item) => item.id === id)?.name || "")
    .filter(Boolean);
}

// One diet per hotel: an invalid or missing selection falls back to Veg.
function effectiveFoodSelections(menu, selectedIds) {
  const ids = Array.isArray(selectedIds) ? selectedIds : [];
  const valid = ids.filter((id) => menu.some((item) => item.id === id));
  if (valid.length) return new Set(valid);
  const fallback = menu.find((item) => item.diet === "veg") || menu[0];
  return new Set(fallback ? [fallback.id] : []);
}

function foodCostPerPerson(hotel, selection, rules, days) {
  const menu = hotelMealMenu(hotel, rules);
  if (!menu.length) return 0;
  const selected = effectiveFoodSelections(menu, selection?.foodSelections);
  return menu.reduce((total, item) => total + (selected.has(item.id) ? Math.max(0, optionalNumber(item.pricePerPersonPerDay) ?? 0) : 0), 0) * days;
}

function activityCostPerPerson(destination, selection) {
  const places = Array.isArray(plannerFor(destination).places) ? plannerFor(destination).places : [];
  if (!places.length) return 0;
  const selected = resolvePlaceActivityKeys(destination, selection.activities || []);
  const selectedSet = new Set(selected);
  if (!selected.length) return 0;
  return places.reduce((total, place) => {
    const placeId = String(place.id || place.name || "");
    if (selectedSet.has(placeId)) return total + (Number(place.entryCostPerPerson) || 0);
    return total + (place.activities || []).reduce((sum, item) => {
      const key = `${placeId}:${item.id}`;
      return sum + (selectedSet.has(key) ? Math.max(0, Number(item.costPerPerson) || 0) : 0);
    }, 0);
  }, 0);
}

// `selection.days` must already be a finite number (wrappers resolve it); null when the trip cannot be priced.
export function getTripCostBreakdownCore(destination, selection = {}, rules = DEFAULT_PLANNER_RULES) {
  const days = selection.days;
  const party = getPartyUnits(selection, rules);
  if (!party) return null;
  const hotel = findHotel(destination, selection);
  const room = selectedRoom(hotel, selection);
  const outbound = selectedTransportLeg(destination, selection, "checkin", party.totalUnits);
  const returnLeg = selectedTransportLeg(destination, selection, "checkout", party.totalUnits);
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const nights = Math.max(0, days - 1);
  const requestedRooms = optionalNumber(selection.rooms);
  const rooms = nights === 0 ? 0 : Number.isInteger(requestedRooms) ? requestedRooms :
    room ? Math.ceil(party.countedGuests / Number(room.capacity || 2)) : 0;
  const minRooms = room ? Math.ceil(party.countedGuests / Number(room.capacity || 2)) : 0;
  if (!hotel || (!room && nights > 0) || (!ownTransport && (!outbound || !returnLeg)) || !Number.isFinite(days) || days < 1 ||
    party.travellers < 1 || (nights > 0 && (rooms < minRooms || rooms < 1))) {
    return null;
  }

  const settings = withDefaults(rules);
  const roomPrice = optionalNumber(room?.pricePerRoomPerNight);
  const outboundPrice = outbound ? optionalNumber(outbound.price) : (ownTransport ? 0 : undefined);
  const returnPrice = returnLeg ? (optionalNumber(returnLeg.returnPrice) ?? optionalNumber(returnLeg.price)) : (ownTransport ? 0 : undefined);
  if ((nights > 0 && roomPrice === undefined) || outboundPrice === undefined || returnPrice === undefined) return null;
  const legDoorFee = (leg) => (leg?.pickupType === "door" ? Math.max(0, optionalNumber(leg.doorPickupFee) ?? 0) : 0);
  const doorPickup = legDoorFee(outbound) + legDoorFee(returnLeg);
  const stay = nights === 0 ? 0 : rooms * nights * roomPrice;
  const outboundTotal = outboundPrice * party.totalUnits;
  const returnTotal = returnPrice * party.totalUnits;
  const transportTotal = outboundTotal + returnTotal;
  const foodRate = foodCostPerPerson(hotel, selection, settings, days);
  const food = foodRate * party.totalUnits;
  const activityRate = activityCostPerPerson(destination, selection, settings);
  const activities = activityRate * party.totalUnits;
  const subtotal = stay + transportTotal + doorPickup + food + activities;
  const adultSubtotal = (party.adultUnits / party.totalUnits) * subtotal;
  const kidSubtotal = (party.kidUnits / party.totalUnits) * subtotal;
  return {
    stay,
    transport: transportTotal,
    transportOutbound: outboundTotal,
    transportReturn: returnTotal,
    doorPickup,
    food,
    activities,
    rooms,
    adults: adultSubtotal,
    kids: kidSubtotal,
    adultUnits: party.adultUnits,
    kidUnits: party.kidUnits,
    total: subtotal,
  };
}

export function estimateTripCostCore(destination, selection = {}, rules = DEFAULT_PLANNER_RULES) {
  return getTripCostBreakdownCore(destination, selection, rules)?.total ?? Infinity;
}

export function packageToTrip(destination, rules = DEFAULT_PLANNER_RULES) {
  if (!isPlannable(destination)) return null;
  const planner = plannerFor(destination);
  const settings = withDefaults(rules);
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const transports = (Array.isArray(planner.transport) ? planner.transport : [])
    .filter((item) => item && item.active !== false)
    .flatMap(transportOptions);
  const slots = settings.timeSlots.filter((slot) => slot.enabled);
  const saved = planner.recommendedPackage;
  const recommended = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const minDays = Math.max(1, Number(planner.minDays) || 1);
  const maxDays = Math.max(minDays, Number(planner.maxDays) || minDays);
  const daysValue = Number(recommended.days);
  const days = Number.isInteger(daysValue) && daysValue >= minDays && daysValue <= maxDays
    ? daysValue
    : minDays;
  const hotel = hotels.find((item) => item.id === recommended.hotelId) || hotels[0] || null;
  const outboundOptions = transports.filter((option) => !option.direction || ["both", "checkin"].includes(option.direction));
  const returnOptions = transports.filter((option) => !option.direction || ["both", "checkout"].includes(option.direction));
  const transport = outboundOptions.find((option) => transportOptionKey(option) === recommended.transportOption) ||
    [...outboundOptions].sort((first, second) => (optionalNumber(first.price) ?? Infinity) - (optionalNumber(second.price) ?? Infinity))[0] || null;
  const sameReturn = transport && returnOptions.find((option) => transportOptionKey(option) === transportOptionKey(transport));
  const returnTransport = returnOptions.find((option) => transportOptionKey(option) === recommended.returnTransportOption) ||
    sameReturn || [...returnOptions].sort((first, second) => (optionalNumber(first.returnPrice) ?? optionalNumber(first.price) ?? Infinity) - (optionalNumber(second.returnPrice) ?? optionalNumber(second.price) ?? Infinity))[0] || null;
  const timeOfDay = slots.some((slot) => slot.id === recommended.timeOfDay)
    ? recommended.timeOfDay
    : slots[0]?.id || "";
  const places = Array.isArray(planner.places) ? planner.places : [];
  const requestedActivities = Array.isArray(recommended.activities)
    ? recommended.activities
    : places.filter((place) => (recommended.interests || []).includes(place.interest)).flatMap((place) =>
        (place.activities || []).length ? place.activities.map((activity) => `${place.id}:${activity.id}`) : [String(place.id || place.name || "")]);
  let rawActivities = resolvePlaceActivityKeys(destination, requestedActivities);
  // Old or partially saved packages can point at removed activities. Keep the
  // valid selections; when none survive, seed a small usable set from inventory.
  if (!rawActivities.length && places.length) {
    rawActivities = places.filter((place) => place.interest).slice(0, 3).map((place) =>
      (place.activities || []).length ? `${place.id}:${place.activities[0].id}` : String(place.id || place.name || "")
    ).filter(Boolean);
  }
  const activities = rawActivities.flatMap((key) => {
        const place = places.find((item) => String(item.id || item.name || "") === key);
        return place?.activities?.length ? [`${key}:${place.activities[0].id}`] : [key];
      });
  const activityPlaces = activities
    ? places.filter((place) => activities.includes(String(place.id || place.name || "")) ||
      (place.activities || []).some((activity) => activities.includes(`${place.id}:${activity.id}`)))
    : [];
  const packageInterests = activities
    ? [...new Set(activityPlaces.map((place) => place.interest).filter(Boolean))]
    : Array.isArray(recommended.interests) ? [...recommended.interests] : [];
  const pickupId = transport?.pickupId || returnTransport?.pickupId || "";
  const pickupCity = settings.pickupCities.find((city) => city.id === pickupId) || null;
  const pickup = pickupCity
    ? { ownTransport: false, cityId: pickupCity.id, cityName: pickupCity.name }
    : { ownTransport: true, cityId: "", cityName: "" };

  const minDate = getMinDate(settings);
  const maxDate = getMaxDate(settings);
  const rawPackageDate = typeof recommended.date === "string" ? recommended.date.trim() : "";
  const destKey = String(destination?.id || destination?.name || "trip");
  const hash = [...destKey].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 7);
  const maxAdv = Math.max(settings.minDaysAhead, Number(settings.maxAdvanceDays) || 365);
  const defaultOffsetDays = maxAdv >= 380
    ? Math.min(maxAdv, 370 + (hash % 30))
    : Math.max(settings.minDaysAhead, maxAdv - (hash % 15));
  const futureDate = new Date();
  futureDate.setHours(0, 0, 0, 0);
  futureDate.setDate(futureDate.getDate() + defaultOffsetDays);
  const fallbackPackageDate = localDateString(futureDate);
  const packageDate = /^\d{4}-\d{2}-\d{2}$/.test(rawPackageDate) && rawPackageDate >= minDate && rawPackageDate <= maxDate
    ? rawPackageDate
    : fallbackPackageDate;

  const trip = {
    destinationId: destination?.id || "",
    destination: destination?.name || "",
    date: packageDate,
    days,
    adults: 1,
    kids: 0,
    kidAges: [],
    travellers: 1,
    travelType: "Solo",
    stay: hotel?.type || "",
    transport: transport?.mode || "Any",
    pickup,
    interests: packageInterests,
    activities,
    timeOfDay,
    mealPlan: hotel ? mealPlanOf(hotel) : "",
    roomTypeId: hotel ? (hotelRoomTypes(hotel)[0]?.id || "") : "",
    foodSelections: hotel ? hotelMealMenu(hotel, settings).slice(0, 1).map((item) => item.id) : [],
    hotel: { id: hotel?.id || "" },
    transportOption: transport ? transportOptionKey(transport) : "",
    outbound: transport ? { transportOption: transportOptionKey(transport) } : undefined,
    return: returnTransport ? { transportOption: transportOptionKey(returnTransport) } : undefined,
  };
  const breakdown = hotel && transport && returnTransport
    ? getTripCostBreakdownCore(destination, trip, settings)
    : null;
  const budget = breakdown
    ? getBudgetTierForCost(breakdown.total, "", settings)
    : settings.budgetTiers[0]?.label || "";

  return { ...trip, budget, budgetPreference: budget };
}

export function getPackageEstimate(destination, rules = DEFAULT_PLANNER_RULES) {
  const planner = plannerFor(destination);
  const issues = [];
  if (!isPlannable(destination)) {
    issues.push("Trip planning is not available for this destination.");
  }
  const recommended = planner.recommendedPackage;
  if (!recommended || typeof recommended !== "object" || Array.isArray(recommended)) {
    issues.push("No recommended package is set.");
  }
  if (issues.length) return { ok: false, issues, trip: null, breakdown: null, total: null };

  const minDays = Number.isInteger(planner.minDays) ? planner.minDays : 1;
  const maxDays = Number.isInteger(planner.maxDays) ? planner.maxDays : minDays;
  if (!Number.isInteger(recommended.days) || recommended.days < minDays || recommended.days > maxDays) {
    issues.push(`Package days must be between ${minDays} and ${maxDays}.`);
  }

  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  if (!hotels.some((hotel) => hotel.id === recommended.hotelId)) {
    issues.push("The package hotel is no longer offered.");
  }
  const transports = Array.isArray(planner.transport)
    ? planner.transport.filter((item) => item && item.active !== false).flatMap(transportOptions)
    : [];
  const outboundOptions = transports.filter((option) => !option.direction || ["both", "checkin"].includes(option.direction));
  const returnOptions = transports.filter((option) => !option.direction || ["both", "checkout"].includes(option.direction));
  if (!outboundOptions.some((option) => transportOptionKey(option) === recommended.transportOption)) {
    issues.push("The package transport option is no longer offered.");
  }
  if (recommended.returnTransportOption && !returnOptions.some((option) => transportOptionKey(option) === recommended.returnTransportOption)) {
    issues.push("The package return transport option is no longer offered.");
  } else if (!recommended.returnTransportOption && !returnOptions.some((option) => transportOptionKey(option) === recommended.transportOption) && !returnOptions.length) {
    issues.push("The package has no return transport option.");
  }

  const offeredInterests = new Set(
    (Array.isArray(planner.interests) ? planner.interests : []).map((interest) => interest.name)
  );
  if (Array.isArray(recommended.activities)) {
    const resolvedActivities = resolvePlaceActivityKeys(destination, recommended.activities);
    if (resolvedActivities.length !== recommended.activities.length) issues.push("Package contains activities no longer offered.");
    if (new Set(recommended.activities).size !== recommended.activities.length) {
      issues.push("Package activities must not contain duplicates.");
    }
    const packageInterests = [...new Set((planner.places || [])
      .filter((place) => resolvedActivities.includes(String(place.id || place.name || "")) ||
        (place.activities || []).some((activity) => resolvedActivities.includes(`${place.id}:${activity.id}`)))
      .map((place) => place.interest).filter(Boolean))];
    const unavailable = packageInterests.filter((name) => !offeredInterests.has(name));
    if (unavailable.length) issues.push(`Package activity interests no longer offered: ${unavailable.join(", ")}.`);
  } else if (!Array.isArray(recommended.interests)) {
    issues.push("Package activities must be a list.");
  } else {
    const unavailable = recommended.interests.filter((name) => !offeredInterests.has(name));
    if (unavailable.length) {
      issues.push(`Package activities no longer offered: ${unavailable.join(", ")}.`);
    }
    if (new Set(recommended.interests).size !== recommended.interests.length) {
      issues.push("Package activities must not contain duplicates.");
    }
  }
  if (issues.length) return { ok: false, issues, trip: null, breakdown: null, total: null };

  const settings = withDefaults(rules);
  const trip = packageToTrip(destination, settings);
  const checked = checkTripCore(destination, trip, settings, (value) => Number(value.maxDays ?? 1));
  if (!checked.ok) {
    issues.push(checked.message);
    return { ok: false, issues, trip, breakdown: null, total: null };
  }

  const breakdown = getTripCostBreakdownCore(destination, trip, settings);
  if (!breakdown || !Number.isFinite(breakdown.total)) {
    issues.push("The recommended package could not be estimated.");
    return { ok: false, issues, trip, breakdown: null, total: null };
  }
  return { ok: true, issues, trip, breakdown, total: breakdown.total };
}

export function getBudgetCap(label, rules = DEFAULT_PLANNER_RULES) {
  const tier = tierFor(label, rules);
  return tier ? capValue(tier) : 0;
}

function localDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getMinDate(rules = DEFAULT_PLANNER_RULES) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + withDefaults(rules).minDaysAhead);
  return localDateString(date);
}

export function getMaxDate(rules = DEFAULT_PLANNER_RULES) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + withDefaults(rules).maxAdvanceDays);
  return localDateString(date);
}

export function isPlannable(destination) {
  return Boolean(destination && destination.published !== false && plannerFor(destination).enabled === true);
}

// `resolveMaxDays(planner)` turns the destination's maxDays into a number; the frontend and backend read a
// missing/odd maxDays differently, so each wrapper passes its own.
export function checkTripCore(destination, trip, rules = DEFAULT_PLANNER_RULES, resolveMaxDays, { requirePickupAddress = false } = {}) {
  if (!destination || destination.published === false) return { ok: false, message: "Choose a published destination." };
  if (!isPlannable(destination)) return { ok: false, message: "Trip planning is not available for this destination yet." };

  const planner = plannerFor(destination);
  const days = Number(trip?.days);
  const partyResult = normalizeTripParty(trip, rules);
  if (!partyResult.ok) return partyResult;
  const party = partyResult.party;
  const minDays = 1;
  const maxDays = MAX_CUSTOM_TRIP_DAYS;
  if (!Number.isInteger(days) || days < minDays || days > maxDays) {
    return { ok: false, message: `Choose a trip length from ${minDays} to ${maxDays} days.` };
  }
  const settings = withDefaults(rules);

  const date = String(trip?.date || "");
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || localDateString(parsedDate) !== date) {
    return { ok: false, message: "Choose a valid travel date." };
  }
  if (date < getMinDate(settings)) return { ok: false, message: `Travel date must be ${getMinDate(settings)} or later.` };
  if (date > getMaxDate(settings)) return { ok: false, message: `Travel date must be on or before ${getMaxDate(settings)}.` };

  const budget = tierFor(trip?.budget, settings);
  if (!budget) return { ok: false, message: "Choose a valid budget range." };
  const stayKnown = parseStayStars(trip?.stay) !== null || PROPERTY_TYPES.includes(trip?.stay);
  if (!stayKnown || !(planner.hotels || []).some((hotel) => hotelMatchesStay(hotel, trip.stay))) {
    return { ok: false, message: "Choose a stay type offered at this destination." };
  }
  const pickup = trip?.pickup;
  const ownTransport = Boolean(pickup?.ownTransport);
  const pickupCityId = typeof pickup?.cityId === "string" ? pickup.cityId.trim() : "";
  if (pickup && !ownTransport && pickupCityId && !settings.pickupCities.some((city) => city.id === pickupCityId)) {
    return { ok: false, message: "Choose a valid pickup city." };
  }

  const transports = transportForPickup(planner.transport || [], pickupCityId, ownTransport);
  if (!ownTransport && trip?.transport !== "Any" && !transports.some((item) =>
    TRANSPORT_MODES.includes(item.mode) &&
    (item.mode === trip?.transport || item.id === trip?.transport || item.name === trip?.transport)
  )) {
    return { ok: false, message: "Choose transport offered at this destination." };
  }

  if (trip?.interests !== undefined && !Array.isArray(trip.interests)) {
    return { ok: false, message: "Choose interests from the available list." };
  }
  const interests = Array.isArray(trip?.interests) ? trip.interests : [];
  if (new Set(interests).size !== interests.length) {
    return { ok: false, message: "Each interest can be selected only once." };
  }
  if (interests.some((name) => typeof name !== "string" ||
    !(planner.interests || []).some((item) => item.name === name))) {
    return { ok: false, message: "Choose only interests offered at this destination." };
  }
  if (trip?.activities !== undefined) {
    if (!Array.isArray(trip.activities) || trip.activities.length > 100 ||
      new Set(trip.activities).size !== trip.activities.length) {
      return { ok: false, message: "Choose activities from the available list." };
    }
    if (trip.activities.some((key) => typeof key !== "string") ||
      resolvePlaceActivityKeys(destination, trip.activities).length !== trip.activities.length) {
      return { ok: false, message: "Choose only activities offered at this destination." };
    }
  }
  if (trip.hotel) {
    const hotel = (planner.hotels || []).find((item) =>
      item.id === trip.hotel || item.name === trip.hotel ||
      item.id === trip.hotel?.id || item.name === trip.hotel?.name
    );
    if (!hotel || !hotelMatchesStay(hotel, trip.stay)) {
      return { ok: false, message: "Choose a hotel offered for the selected stay type." };
    }
  }
  const hotel = (planner.hotels || []).find((item) => item.id === (trip.hotel?.id || trip.hotel));
  if (trip.roomTypeId && !hotelRoomTypes(hotel).some((room) => room.id === trip.roomTypeId)) {
    return { ok: false, message: "Choose a room type offered by this hotel." };
  }
  if (hotel) {
    const room = selectedRoom(hotel, trip);
    const partyCost = getPartyUnits(trip, settings);
    const minimumRooms = room && partyCost
      ? Math.ceil(partyCost.countedGuests / Number(room.capacity || 2))
      : 0;
    const requestedRooms = optionalNumber(trip.rooms) ?? minimumRooms;
    if (days > 1 && requestedRooms > 50) return { ok: false, message: "Room count cannot exceed 50." };
    if (days > 1 && (!Number.isInteger(requestedRooms) || requestedRooms < minimumRooms)) {
      return { ok: false, message: `Choose at least ${minimumRooms} room${minimumRooms === 1 ? "" : "s"} for your group.` };
    }
    const menu = hotelMealMenu(hotel, settings);
    const foodSelections = Array.isArray(trip.foodSelections) ? trip.foodSelections : [];
    if (new Set(foodSelections).size !== foodSelections.length ||
      foodSelections.some((id) => !menu.some((item) => item.id === id))) {
      return { ok: false, message: "Choose food options offered by this hotel." };
    }
    const pickOne = new Map();
    for (const id of foodSelections) {
      const item = menu.find((row) => row.id === id);
      if (item?.mode !== "pick-one") continue;
      const category = String(item.category || "Other");
      pickOne.set(category, (pickOne.get(category) || 0) + 1);
      if (pickOne.get(category) > 1) return { ok: false, message: `Choose only one ${category} food option.` };
    }
  }
  const validLeg = (leg, direction, legacyKey = "") => {
    const key = leg?.transportOption || legacyKey;
    if (!key) return true;
    return transports.filter((item) => !item.direction || item.direction === "both" || item.direction === direction)
      .flatMap(transportOptions).some((option) => transportOptionKey(option) === key);
  };
  if (!validLeg(trip.outbound, "checkin", trip.transportOption)) {
    return { ok: false, message: "Choose an outbound transport option offered for check-in." };
  }
  if (!validLeg(trip.return, "checkout")) {
    return { ok: false, message: "Choose a return transport option offered for check-out." };
  }
  const findSelectedOption = (leg, direction, legacyKey = "") => {
    const key = leg?.transportOption || legacyKey;
    if (!key) return null;
    return transports.filter((item) => !item.direction || item.direction === "both" || item.direction === direction)
      .flatMap(transportOptions).find((option) => transportOptionKey(option) === key) || null;
  };
  const outboundOpt = findSelectedOption(trip.outbound, "checkin", trip.transportOption);
  const returnOpt = findSelectedOption(trip.return, "checkout");
  const needsDoorPickup = requirePickupAddress && !ownTransport && (outboundOpt?.pickupType === "door" || returnOpt?.pickupType === "door");
  if (needsDoorPickup) {
    const line = String(pickup?.address?.line || "").trim();
    const landmark = String(pickup?.address?.landmark || "").trim();
    const pincode = String(pickup?.address?.pincode || "").trim();
    const phone = String(pickup?.contactPhone || "").trim();
    if (line.length < 10 || line.length > 200) {
      return { ok: false, message: "Pickup address line must be 10 to 200 characters." };
    }
    if (landmark.length > 100) {
      return { ok: false, message: "Pickup landmark must be up to 100 characters." };
    }
    if (!/^\d{6}$/.test(pincode)) {
      return { ok: false, message: "Pickup PIN code must be 6 digits." };
    }
    if (!/^[+\d][\d\s()-]{6,20}$/.test(phone)) {
      return { ok: false, message: "Enter a valid pickup contact phone number." };
    }
  }
  if (estimateTripCostCore(destination, { ...trip, ...party, days }, settings) > capValue(budget)) {
    return { ok: false, message: settings.plannerMessages.overBudget };
  }
  return { ok: true };
}


export const mergePlannerRules = withDefaults;
const getCleanTripCostBreakdown = getTripCostBreakdownCore;

const STAY_TYPES = PROPERTY_TYPES;
const DEFAULT_RULES = DEFAULT_PLANNER_RULES;
const rulesWithDefaults = mergePlannerRules;
const numberOr = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

// Lenient: a missing or unreadable `days` falls back to the destination's minimum (or 2) so the form can show a price while typing.
export function getTripCostBreakdown(destination, selection = {}, rules = DEFAULT_RULES) {
  const days = numberOr(selection?.days, numberOr(plannerFor(destination).minDays, 2));
  return getCleanTripCostBreakdown(destination, Object.assign({}, selection, { days }), rules);
}

export function estimateTripCost(destination, selection = {}, rules = DEFAULT_RULES) {
  return getTripCostBreakdown(destination, selection, rules)?.total ?? Infinity;
}

export function checkTrip(destination, trip, rules = DEFAULT_RULES, options = {}) {
  return checkTripCore(destination, trip, rules, (planner) => numberOr(planner.maxDays, 1), options);
}

export function isBudgetTierAvailable(label, cost, rules = DEFAULT_RULES) {
  const tiers = rulesWithDefaults(rules).budgetTiers;
  const tierIndex = tiers.findIndex((tier) => tier.label === label);
  const amount = Number(cost);
  return tierIndex >= 0 &&
    Number.isFinite(amount) &&
    capValue(tiers[tierIndex]) >= amount;
}

export function getAllowedStays(destination, selection = {}, rules = DEFAULT_RULES) {
  const cap = getBudgetCap(selection.budget, rules);
  const types = [...new Set((plannerFor(destination).hotels || []).map((hotel) => hotel.type)
    .filter((type) => STAY_TYPES.includes(type)))];
  return types.filter((stay) =>
    estimateTripCost(destination, { ...selection, stay, hotel: null }, rules) <= cap);
}

export function getAllowedTransport(destination, selection = {}, rules = DEFAULT_RULES) {
  const cap = getBudgetCap(selection.budget, rules);
  const raw = Array.isArray(plannerFor(destination).transport) ? plannerFor(destination).transport : [];
  const filtered = transportForPickup(raw, selection?.pickup?.cityId, Boolean(selection?.pickup?.ownTransport));
  const modes = [...new Set(filtered.map((item) => item.mode)
    .filter((mode) => TRANSPORT_MODES.includes(mode)))];
  const allowed = modes.filter((transport) =>
    estimateTripCost(destination, { ...selection, transport }, rules) <= cap);
  if (modes.length && estimateTripCost(destination, { ...selection, transport: "Any" }, rules) <= cap) {
    return ["Any", ...allowed];
  }
  return allowed;
}

export function getMaxTravellers(destination, selection = {}, rules = DEFAULT_RULES) {
  const settings = rulesWithDefaults(rules);
  const cap = getBudgetCap(selection.budget, rules);
  const planner = plannerFor(destination);
  const days = numberOr(selection.days, numberOr(planner.minDays, 2));
  let maximum = 0;
  for (let travellers = 1; travellers <= settings.maxTravellers; travellers += 1) {
    const cost = estimateTripCost(destination, {
      ...selection,
      days,
      travellers,
      stay: undefined,
      hotel: null,
      transport: "Any",
      interests: [],
    }, rules);
    if (cost <= cap) maximum = travellers;
  }
  return maximum;
}

export function getAllowedDays(destination, selection = {}, rules = DEFAULT_RULES) {
  const planner = plannerFor(destination);
  const minDays = 1;
  const maxDays = Math.floor(numberOr(planner.maxDays, minDays));
  const cap = getBudgetCap(selection.budget, rules);
  const allowed = [];
  for (let days = minDays; days <= maxDays; days += 1) {
    if (estimateTripCost(destination, { ...selection, days }, rules) <= cap) allowed.push(days);
  }
  return allowed;
}

export function getAllowedInterests(destination, selection = {}, rules = DEFAULT_RULES) {
  const cap = getBudgetCap(selection.budget, rules);
  const offered = (plannerFor(destination).interests || [])
    .map((interest) => interest.name)
    .filter((name) => typeof name === "string" && name.trim() !== "");
  return offered.filter((name) => {
    const interests = Array.isArray(selection.interests) ? selection.interests : [];
    const next = interests.includes(name) ? interests : [...interests, name];
    return estimateTripCost(destination, { ...selection, interests: next }, rules) <= cap;
  });
}

export function getCheapestTripSelection(destination, selection = {}, rules = DEFAULT_RULES) {
  return getBestMatchTripSelection(destination, selection, Infinity, rules, false);
}

export function getBestMatchTripSelection(destination, selection = {}, budgetCap = Infinity, rules = DEFAULT_RULES, preferStars = true) {
  const planner = plannerFor(destination);
  const party = getPartyUnits(selection, rules);
  if (!party) return null;
  const hotels = planner.hotels || [];
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const rawTransport = Array.isArray(planner.transport) ? planner.transport : [];
  const allTransport = transportForPickup(rawTransport, selection?.pickup?.cityId, ownTransport).flatMap(transportOptions);
  const outboundOptions = ownTransport
    ? [null]
    : allTransport.filter((option) => !option.direction || ["both", "checkin"].includes(option.direction));
  const returnOptions = ownTransport
    ? [null]
    : allTransport.filter((option) => !option.direction || ["both", "checkout"].includes(option.direction));
  const candidates = [];
  hotels.forEach((hotel) => (Number(selection.days) === 1 && !hotelRoomTypes(hotel).length ? [null] : hotelRoomTypes(hotel)).forEach((room) => {
    const minimum = room ? Math.max(1, Math.ceil(party.countedGuests / Number(room.capacity || 2))) : 0;
    const rooms = Math.max(minimum, optionalNumber(selection.rooms) || minimum);
    outboundOptions.forEach((outbound) => {
      const sameOption = outbound && returnOptions.find((option) => option && transportOptionKey(option) === transportOptionKey(outbound));
      const possibleReturns = sameOption ? [sameOption] : returnOptions;
      possibleReturns.forEach((returnLeg) => {
      const breakdown = getTripCostBreakdown(destination, {
        ...selection,
        hotel: hotel.id,
        roomTypeId: room?.id,
        rooms,
        outbound: outbound ? { transportOption: transportOptionKey(outbound) } : undefined,
        return: returnLeg ? { transportOption: transportOptionKey(returnLeg) } : undefined,
      }, rules);
      if (!breakdown || breakdown.total > budgetCap) return;
      const reserved = breakdown.food + breakdown.activities;
      const available = Number.isFinite(budgetCap) ? Math.max(1, budgetCap - reserved) : breakdown.stay + breakdown.transport;
      const ratio = Number.isFinite(budgetCap)
        ? Math.abs(breakdown.stay - available * 0.6) + Math.abs(breakdown.transport - available * 0.4)
        : breakdown.total;
      candidates.push({ hotel, room, rooms, outbound, returnLeg, breakdown, total: breakdown.total, ratio });
      });
    });
  }));
  candidates.sort((first, second) => preferStars
    ? hotelStars(second.hotel) - hotelStars(first.hotel) || first.ratio - second.ratio || Number(second.hotel.rating || 0) - Number(first.hotel.rating || 0)
    : first.total - second.total || Number(second.hotel.rating || 0) - Number(first.hotel.rating || 0));
  const best = candidates[0];
  return best ? { ...best, transport: best.outbound } : null;
}

export function getAffordableStays(destination, selection = {}, rules = DEFAULT_RULES) {
  const types = [...new Set((plannerFor(destination).hotels || []).map((hotel) => hotel.type)
    .filter((type) => STAY_TYPES.includes(type)))];
  const cap = getBudgetCap(selection.budget, rules);
  return types
    .map((stay) => ({
      stay,
      choice: getCheapestTripSelection(destination, { ...selection, stay, transport: "Any" }, rules),
    }))
    .filter(({ choice }) => choice && choice.total <= cap)
    .sort((first, second) => first.choice.total - second.choice.total)
    .map(({ stay }) => stay);
}

export function getAffordableTransport(destination, selection = {}, rules = DEFAULT_RULES) {
  const raw = Array.isArray(plannerFor(destination).transport) ? plannerFor(destination).transport : [];
  const filtered = transportForPickup(raw, selection?.pickup?.cityId, Boolean(selection?.pickup?.ownTransport));
  const modes = [...new Set(filtered.map((item) => item.mode)
    .filter((mode) => TRANSPORT_MODES.includes(mode)))];
  const cap = getBudgetCap(selection.budget, rules);
  const allowed = modes
    .map((transport) => ({
      transport,
      choice: getCheapestTripSelection(destination, { ...selection, transport }, rules),
    }))
    .filter(({ choice }) => choice && choice.total <= cap)
    .sort((first, second) => first.choice.total - second.choice.total)
    .map(({ transport }) => transport);
  const anyChoice = getCheapestTripSelection(destination, { ...selection, transport: "Any" }, rules);
  return anyChoice && anyChoice.total <= cap ? ["Any", ...allowed] : allowed;
}


export const SUGGESTED_INTERESTS = [
  "Sightseeing", "Food", "Beaches", "Mountains", "Adventure", "Shopping",
  "Nightlife", "Culture", "Nature", "Photography", "Relaxation",
  "Wildlife", "Spirituality", "Water Sports", "Trekking",
];
export const MAX_INTEREST_NAME = 40;


export function getDestinationPriceText(destination, rules) {
  const estimate = getPackageEstimate(destination, rules);
  if (estimate.ok) {
    return `₹${Math.round(estimate.total).toLocaleString("en-IN")}`;
  }
  if (destination?.price === null || destination?.price === undefined) return "";
  return String(destination.price);
}

// SCHEDULE VALIDATION AND ITINERARY GENERATION
// Planner validation, itinerary generation, schedule defaults, and sample place data.


const PRICE_TYPES = ["perPerson", "perTrip", "perDay"];

// The optional time fields of a slot. Older saved slots have none of them.
function slotTimesAreValid(slot) {
  const time = (value) => value === undefined || (typeof value === "string" && parseMinutes(value) !== null);
  return (slot.startMinutes === undefined ||
      (Number.isInteger(slot.startMinutes) && slot.startMinutes >= 0 && slot.startMinutes < 1440)) &&
    (slot.day1Mode === undefined || ["activities", "checkInOnly"].includes(slot.day1Mode)) &&
    time(slot.day1Start) && time(slot.arrivesAt);
}

export function validatePlannerRules(rules = {}) {
  const slots = rules.timeSlots;
  if (!Array.isArray(slots) || !slots.length || !slots.some((slot) => slot.enabled === true)) {
    return "Keep at least one time-of-day slot enabled.";
  }
  const slotIds = new Set();
  const slotLabels = new Set();
  for (const slot of slots) {
    const label = String(slot.label || "").trim();
    if (!label || !String(slot.id || "").trim() ||
      !Number.isInteger(slot.startHour) || slot.startHour < 0 || slot.startHour > 23) {
      return "Every time slot needs a label and a valid start time.";
    }
    if (!slotTimesAreValid(slot)) {
      return `Choose a valid Day 1 setting, Day 1 start and arrival time for "${label}".`;
    }
    if (slotIds.has(slot.id) || slotLabels.has(label.toLowerCase())) {
      return "Time slot IDs and labels must be unique.";
    }
    slotIds.add(slot.id);
    slotLabels.add(label.toLowerCase());
  }
  if (!Array.isArray(rules.travelTypes) || !rules.travelTypes.length) {
    return "Keep at least one travel type.";
  }
  const typeNames = new Set();
  for (const type of rules.travelTypes) {
    const name = String(type.name || "").trim();
    if (!name || typeof type.allowsKids !== "boolean" ||
      !Number.isInteger(type.minAdults) || type.minAdults < 1 ||
      !Number.isInteger(type.maxAdults) || type.maxAdults < type.minAdults) {
      return "Each travel type needs a name, kids setting, and valid adult limits (minimum cannot exceed maximum).";
    }
    if (typeNames.has(name.toLowerCase())) return "Travel type names must be unique.";
    typeNames.add(name.toLowerCase());
  }
  if (!Number.isInteger(rules.maxKids) || rules.maxKids < 0) {
    return "Maximum kids must be a whole number of zero or more.";
  }
  if (!Array.isArray(rules.kidAgeBands) || !rules.kidAgeBands.length) {
    return "Keep at least one kid age band.";
  }
  const bandLabels = new Set();
  const bands = [...rules.kidAgeBands].sort((a, b) => a.minAge - b.minAge);
  let previousMax = -1;
  for (const band of bands) {
    const label = String(band.label || "").trim();
    if (!label || !Number.isInteger(band.minAge) || band.minAge < 0 ||
      !Number.isInteger(band.maxAge) || band.maxAge < band.minAge || band.maxAge > 120 ||
      typeof band.factor !== "number" || !Number.isFinite(band.factor) ||
      band.factor < 0 || band.factor > 2) {
      return "Each kid age band needs a label, valid age range, and factor from 0 to 2.";
    }
    if (bandLabels.has(label.toLowerCase())) return "Kid age band labels must be unique.";
    if (band.minAge <= previousMax) return "Kid age ranges must not overlap.";
    bandLabels.add(label.toLowerCase());
    previousMax = band.maxAge;
  }
  if (["kidsType", "typeSwitch", "overBudget"].some((key) =>
    typeof rules.plannerMessages?.[key] !== "string" || !rules.plannerMessages[key].trim()
  )) {
    return "Visitor messages cannot be empty.";
  }
  return "";
}

export function validatePlannerData(planner = {}) {
  if (!Number.isInteger(Number(planner.minDays)) || Number(planner.minDays) < 1 ||
    !Number.isInteger(Number(planner.maxDays)) || Number(planner.maxDays) < Number(planner.minDays)) {
    return "Set valid planner day limits.";
  }
  if (planner.recommendedPackage !== undefined && planner.recommendedPackage !== null) {
    const recommended = planner.recommendedPackage;
    const fields = ["days", "date", "hotelId", "transportOption", "returnTransportOption", "interests", "activities", "timeOfDay"];
    if (!recommended || typeof recommended !== "object" || Array.isArray(recommended) ||
      Object.keys(recommended).some((key) => !fields.includes(key))) {
      return "Recommended package must contain only days, date, hotel, transport, return transport, activities and time of day.";
    }
    if (recommended.days !== undefined && !Number.isInteger(recommended.days)) {
      return "Recommended package days must be a whole number.";
    }
    if (["date", "hotelId", "transportOption", "returnTransportOption", "timeOfDay"].some((key) =>
      recommended[key] !== undefined && typeof recommended[key] !== "string"
    )) {
      return "Recommended package hotel, transport and time selections must be text.";
    }
    if (recommended.interests !== undefined &&
      (!Array.isArray(recommended.interests) || recommended.interests.some((name) => typeof name !== "string"))) {
      return "Recommended package activities must be a list of names.";
    }
    if (recommended.activities !== undefined &&
      (!Array.isArray(recommended.activities) || recommended.activities.some((key) => typeof key !== "string"))) {
      return "Recommended package activities must be a list of place IDs.";
    }
  }

  for (const hotel of planner.hotels || []) {
    const pricePerPersonPerDay = hotel.pricePerPersonPerDay ?? hotel.pricePerNight;
    if (!hotel.name.trim() || !STAY_TYPES.includes(hotel.type) ||
      !Number.isFinite(Number(pricePerPersonPerDay)) || Number(pricePerPersonPerDay) < 0 ||
      !Number.isFinite(Number(hotel.rating)) || Number(hotel.rating) < 0 || Number(hotel.rating) > 5) {
      return "Enter a hotel name, valid type, non-negative price per person per day and rating from 0 to 5.";
    }
    const stars = Number(hotel.stars);
    if (hotel.stars !== undefined && (!Number.isInteger(stars) || stars < 1 || stars > 5)) {
      return "Choose 1 to 5 stars for every hotel.";
    }
  }
  for (const transport of planner.transport || []) {
    if (!transport.name.trim() || !TRANSPORT_MODES.includes(transport.mode) ||
      !PRICE_TYPES.includes(transport.priceType) ||
      !Number.isFinite(Number(transport.price)) || Number(transport.price) < 0) {
      return "Enter a transport name, valid mode and price type, and a non-negative price.";
    }
    for (const cls of transport.classes || []) {
      if (!String(cls.name || "").trim() || !PRICE_TYPES.includes(cls.priceType || transport.priceType) ||
        !Number.isFinite(Number(cls.price)) || Number(cls.price) < 0) {
        return `Every ticket class of ${transport.name} needs a name and a non-negative price.`;
      }
    }
  }
  for (const day of planner.itinerary || []) {
    for (const activity of day.activities || []) {
      if (!String(activity.title || "").trim()) return `Day ${day.day} has an activity without a title.`;
    }
  }
  for (const place of planner.places || []) {
    if (place.durationHours !== undefined && place.durationHours !== "" &&
      !(Number(place.durationHours) >= 0.5 && Number(place.durationHours) <= 12)) {
      return `"${place.name || "A place"}" must last between 0.5 and 12 hours.`;
    }
    if (place.bestTimeOfDay !== undefined && place.bestTimeOfDay !== "" && !normalizeBestTime(place.bestTimeOfDay)) {
      return `"${place.name || "A place"}" has an unknown best time of day.`;
    }
    for (const field of ["opensAt", "closesAt"]) {
      if (place[field] !== undefined && place[field] !== "" && parseMinutes(place[field]) === null) {
        return `"${place.name || "A place"}" needs a valid ${field === "opensAt" ? "opening" : "closing"} time.`;
      }
    }
  }
  const schedule = planner.schedule || {};
  const inRange = (value, min, max) => value === undefined || value === "" || (Number(value) >= min && Number(value) <= max);
  if (!inRange(schedule.activitiesPerDay, 1, 4)) return "Activities per day must be from 1 to 4.";
  if (!inRange(schedule.gapMinutes, 0, 180)) return "Gap between activities must be from 0 to 180 minutes.";
  if (!inRange(schedule.defaultDurationHours, 0.5, 12)) return "Default hours must be from 0.5 to 12.";
  if (!inRange(schedule.departure?.leaveByHour, 0, 23)) return "Choose a valid leave-by time.";
  const timeError = scheduleTimeError(schedule);
  if (timeError) return timeError;
  if (String(schedule.dayTitlePattern || "").length > 80) return "Day title pattern can be up to 80 characters.";
  const seenInterests = new Set();
  for (const interest of planner.interests || []) {
    const name = String(interest.name || "").trim();
    if (!name) return "Give every interest a name (or remove the empty one).";
    if (name !== interest.name) return "Interest names cannot start or end with a space.";
    if (name.length > MAX_INTEREST_NAME) return `Interest names can be up to ${MAX_INTEREST_NAME} characters.`;
    if (seenInterests.has(name.toLowerCase())) return `"${name}" is listed twice. Interest names must be unique.`;
    seenInterests.add(name.toLowerCase());
  }
  if (planner.enabled) {
    if (!(planner.hotels || []).length) return "Add at least one hotel before enabling the planner.";
    if (!(planner.transport || []).length) return "Add at least one transport option before enabling the planner.";
    if (!(planner.interests || []).length) return "Add at least one interest before enabling the planner.";
  }
  return "";
}

function activityHour(value) {
  const match = /^\s*(\d{1,2})(?::\d{2})?\s*(AM|PM)?/i.exec(String(value || ""));
  if (!match) return null;
  let hour = Number(match[1]);
  const meridiem = match[2]?.toUpperCase();
  if (hour < 0 || hour > 23) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (meridiem === "PM" ? 12 : 0);
  }
  return hour;
}

// Day plan written by the admin (Destinations > Trip planner > Day-by-day plan).
// If the trip is longer than the written plan, the last written days repeat in order.
function adminDay(planner, dayNumber) {
  const plan = (Array.isArray(planner?.itinerary) ? planner.itinerary : [])
    .filter((day) => Array.isArray(day.activities) && day.activities.length)
    .sort((a, b) => a.day - b.day);
  if (!plan.length) return null;
  return plan.find((day) => day.day === dayNumber) || null;
}

// "09:00 AM", "9:30 pm" or "14:00" -> minutes after midnight, or null when unreadable.
export function parseMinutes(value) {
  const match = /^\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*$/i.exec(String(value || ""));
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = match[3]?.toUpperCase();
  if (minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (meridiem === "PM" ? 12 : 0);
  } else if (hour > 23) return null;
  return hour * 60 + minute;
}

export function formatMinutes(total) {
  const minutes = ((Math.round(total) % 1440) + 1440) % 1440;
  const hour = Math.floor(minutes / 60);
  return `${String(hour % 12 || 12).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

// Start of a time slot in minutes. `startMinutes` is the real value; older saved slots only have `startHour`.
// `startHour` is still written for compatibility, rounded down (12:30 is stored as 12).
export const slotStartMinutes = (slot) =>
  Number.isInteger(slot?.startMinutes) ? slot.startMinutes : Number(slot?.startHour ?? 8) * 60;

// Day 1 settings of a time slot, in minutes. Slots the admin added without them start at their own time.
export function slotDay1(slot) {
  const arrivesAt = parseMinutes(slot?.arrivesAt) ?? slotStartMinutes(slot);
  return {
    mode: slot?.day1Mode === "checkInOnly" ? "checkInOnly" : "activities",
    start: parseMinutes(slot?.day1Start) ?? arrivesAt,
    arrivesAt,
  };
}

// Leave-by time in minutes. `leaveByMinutes` is the real value; older destinations only have `leaveByHour`.
// `leaveByHour` is still written for compatibility, rounded down (12:30 is stored as 12).
export const leaveByMinutes = (departure) =>
  Number.isInteger(departure?.leaveByMinutes)
    ? departure.leaveByMinutes
    : Number(departure?.leaveByHour ?? DEFAULT_SCHEDULE.departure.leaveByHour) * 60;

// Why the day window, meals or check-in time cannot be saved ("" when they can). Same rules as the backend.
export function scheduleTimeError(schedule = {}) {
  const settings = scheduleSettings({ schedule });
  const time = (value) => (typeof value === "string" ? parseMinutes(value) : null);
  const dayStart = time(settings.dayStart);
  const dayEnd = time(settings.dayEnd);
  if (dayStart === null || dayEnd === null || dayStart >= dayEnd) return "The day must start before it ends.";
  const leave = schedule.departure?.leaveByMinutes;
  if (leave !== undefined && !(Number.isInteger(leave) && leave >= 0 && leave < 1440)) return "Choose a valid leave-by time.";
  const checkIn = settings.arrival.checkInTime;
  if (checkIn && time(checkIn) === null) return "Choose a valid hotel check-in time.";
  const timing = settings.timing;
  if (timing.hotelCheckOutTime !== undefined && timing.hotelCheckOutTime !== "" && time(timing.hotelCheckOutTime) === null) {
    return "Choose a valid hotel check-out time.";
  }
  for (const [key, label] of [["latestFirstActivity", "latest first activity"],
    ["eveningStartsAt", "evening start"], ["nightStartsAt", "night start"], ["eveningEndsAt", "evening end"]]) {
    if (time(timing[key]) === null) return `Choose a valid ${label} time.`;
  }
  const minutesIn = (value, min, max) => value === undefined || value === "" ||
    (Number(value) >= min && Number(value) <= max);
  if (!minutesIn(timing.restMinutes, 0, 240)) return "Rest after arrival must be from 0 to 240 minutes.";
  if (!minutesIn(timing.extraTransferMinutes, 0, 240)) return "Extra transfer minutes must be from 0 to 240.";
  if (!minutesIn(timing.checkOutMinutes, 0, 180)) return "Check-out time must be from 0 to 180 minutes.";
  const latest = time(timing.latestFirstActivity);
  const evening = time(timing.eveningStartsAt);
  const night = time(timing.nightStartsAt);
  const eveningEnd = time(timing.eveningEndsAt);
  if (evening >= eveningEnd) return "The evening must start before it ends.";
  if (night < evening || night >= eveningEnd) return "The night must start after the evening begins and before it ends.";
  if (latest <= dayStart || latest > eveningEnd) {
    return "The latest first activity must be after day start and not after evening end.";
  }
  const meals = [];
  for (const key of MEAL_KEYS) {
    const meal = settings.meals[key];
    const start = time(meal.start);
    if (start === null || !Number.isInteger(meal.minutes) || meal.minutes < 1 || meal.minutes > 240 ||
      start + meal.minutes > 1440) {
      return `Set a valid start time and 1 to 240 minutes for ${key}.`;
    }
    if ([meal.title, meal.text].some((value) => typeof value !== "string" || value.length > 200)) {
      return `The ${key} title and text can be up to 200 characters.`;
    }
    meals.push({ key, start, end: start + meal.minutes });
  }
  meals.sort((a, b) => a.start - b.start);
  const clash = meals.findIndex((meal, index) => index > 0 && meal.start < meals[index - 1].end);
  return clash > 0 ? `${meals[clash - 1].key} and ${meals[clash].key} overlap.` : "";
}

const BEST_TIMES = ["Morning", "Afternoon", "Evening", "Night", "Any"];

// "evening" / "Evening" / "" -> "Evening" / "" ; unknown text is treated as not set.
export function normalizeBestTime(value) {
  const text = String(value || "").trim().toLowerCase();
  return BEST_TIMES.find((name) => name.toLowerCase() === text) || "";
}

// `bestTimeOfDay` is the scheduler's label. `bestTime` already holds a season ("November – February") on
// most places, so it is only read when it happens to hold one of the labels. Anything else stays flexible,
// which is why plans saved before this field existed do not move.
function placeBestTime(place) {
  return normalizeBestTime(place?.bestTimeOfDay) || normalizeBestTime(place?.bestTime) || "Any";
}

// The minutes a place may start and end in on a day, from its best time of day and opening hours.
function placeWindow(place, window, timing) {
  if (!window) return null;
  const best = placeBestTime(place);
  const evening = parseMinutes(timing.eveningStartsAt) ?? 17 * 60;
  const night = parseMinutes(timing.nightStartsAt) ?? 21 * 60;
  const eveningEnd = parseMinutes(timing.eveningEndsAt) ?? 23 * 60;
  // Evening and night places may run past "Day ends" (but never past a real departure), up to the evening end.
  const lateUntil = Math.min(eveningEnd, window.eveningUntil ?? window.until);
  const band = best === "Morning" ? [window.from, Math.min(12 * 60, window.until)]
    : best === "Afternoon" ? [Math.max(12 * 60, window.from), Math.min(evening, window.until)]
      : best === "Evening" ? [Math.max(evening, window.from), lateUntil]
        : best === "Night" ? [Math.max(night, window.from), lateUntil]
          : [window.from, window.until];
  let from = band[0];
  let until = band[1];
  const opensAt = parseMinutes(place.opensAt);
  const closesAt = parseMinutes(place.closesAt);
  if (opensAt !== null) from = Math.max(from, opensAt);
  if (closesAt !== null) until = Math.min(until, closesAt);
  return from < until ? { from, until } : null;
}

const roundUpMinutes = (value, step) => Math.ceil(value / step) * step;

// What the trip pages pass: the real tickets, the party and the travel arrangement.
// The same helper feeds CreateTrip and TripOptions, so both pages schedule the same trip.
export function tripScheduleContext({ outbound, returnLeg, ownTransport, tripData } = {}) {
  const arrival = outbound || tripData?.outbound || null;
  const departure = returnLeg || tripData?.return || null;
  return {
    ownTransport: ownTransport === undefined ? Boolean(tripData?.pickup?.ownTransport) : Boolean(ownTransport),
    arrival: {
      mode: arrival?.mode || "",
      time: arrival?.arriveTime || "",
      dayOffset: Math.max(0, Number(arrival?.arriveDayOffset) || 0),
    },
    departure: { mode: departure?.mode || "", time: departure?.departTime || "" },
    party: {
      adults: Math.max(1, Number(tripData?.adults ?? tripData?.travellers) || 1),
      kids: Math.max(0, Number(tripData?.kids) || 0),
      kidAges: Array.isArray(tripData?.kidAges) ? tripData.kidAges : [],
    },
    hotelId: tripData?.hotel?.id || tripData?.hotel || "",
  };
}

// Readable ticket times from the context; a missing or unreadable time falls back to the slot rules.
function normalizeScheduleContext(context, rules) {
  const ownTransport = Boolean(context?.ownTransport);
  const arrivalAt = parseMinutes(context?.arrival?.time);
  const departureAt = parseMinutes(context?.departure?.time);
  return {
    ownTransport,
    arrival: arrivalAt === null ? null : {
      mode: context?.arrival?.mode || "",
      at: arrivalAt,
      dayOffset: Math.max(0, Number(context?.arrival?.dayOffset) || 0),
    },
    departure: departureAt === null ? null : { mode: context?.departure?.mode || "", at: departureAt },
    party: context?.party || { adults: 1, kids: 0, kidAges: [] },
    rules,
  };
}

// Why Day 1 has no activities when the ticket lands late.
function realArrivalNote(arrival, dayCount, index, nextStart) {
  const next = index + 1 < dayCount
    ? `Your first activity is on Day ${index + 2} at ${formatMinutes(nextStart)}.`
    : "Add another day to include activities.";
  return `You arrive at ${formatMinutes(arrival.at)}, so Day 1 is for check-in and rest. ${next}`;
}

function dayOneNote(slot, dayCount, dayStart) {
  const label = String(slot?.label || "").toLowerCase();
  const when = !label ? "late" : label === "night" ? "at night" : `in the ${label}`;
  const next = dayCount > 1
    ? `Your first activity is on Day 2 at ${formatMinutes(dayStart)}.`
    : "Add another day to include activities.";
  return `You arrive ${when}, so Day 1 is for check-in and rest. ${next}`;
}

// Auto schedule (planner.schedule.enabled): packs the places of the picked interests into each day's
// time window, spread evenly and taken in turn from each interest. Returns { days, unscheduled, notes }.
function generateAutoPlan(destination, days, interests, rules, timeOfDay, selectedActivities, context) {
  const planner = destination?.planner;
  const settings = scheduleSettings(planner);
  const enabledSlots = (rules.timeSlots || DEFAULT_PLANNER_RULES.timeSlots).filter((slot) => slot.enabled);
  const chosenSlot = enabledSlots.find((slot) => slot.id === timeOfDay) || enabledSlots[0];
  // rules that were not merged yet still get the default Day 1 fields
  const arrivalSlot = { ...DEFAULT_TIME_SLOTS.find((slot) => slot.id === chosenSlot?.id), ...chosenSlot };
  const day1 = slotDay1(arrivalSlot);
  const leaveMin = leaveByMinutes(settings.departure);
  const dayStart = parseMinutes(settings.dayStart) ?? 10 * 60;
  const dayEnd = parseMinutes(settings.dayEnd) ?? 18 * 60;
  const dayCount = Math.max(0, Number(days) || 0);
  const perDay = Math.min(4, Math.max(1, Math.floor(Number(settings.activitiesPerDay)) || 1));
  const gap = Math.max(0, Number(settings.gapMinutes) || 0);
  const timing = settings.timing;
  const rest = Math.max(0, Number(timing.restMinutes) || 0);
  const extraTransfer = Math.max(0, Number(timing.extraTransferMinutes) || 0);

  // The real ticket times, when the trip has them. Without them the old slot and leave-by rules run unchanged.
  const trip = normalizeScheduleContext(context, rules);
  const realArrival = trip.ownTransport ? null : trip.arrival;
  const realDeparture = trip.ownTransport ? null : trip.departure;
  // An overnight ticket (arriveDayOffset) moves the arrival day forward; the earlier days are travel days.
  // An offset >= dayCount means the ticket arrives after the trip ends.
  const rawArrivalOffset = realArrival ? Math.max(0, realArrival.dayOffset || 0) : 0;
  const arrivesAfterTrip = Boolean(realArrival) && dayCount > 0 && rawArrivalOffset >= dayCount;
  const arrivalIndex = realArrival ? (arrivesAfterTrip ? dayCount : rawArrivalOffset) : 0;
  const latestFirst = parseMinutes(timing.latestFirstActivity) ?? dayEnd;
  const checkInTime = parseMinutes(settings.arrival.checkInTime);
  let firstPossible = null;
  let arrivalCheckInOnly = false;
  if (realArrival && !arrivesAfterTrip) {
    const transfer = transportBuffersFor(realArrival.mode, rules).toHotel + extraTransfer;
    firstPossible = roundUpMinutes(realArrival.at + transfer + rest, 15);
    // "Allow sightseeing before hotel check-in" off keeps guests at the hotel until check-in opens (multi-day only).
    if (dayCount > 1 && timing.allowBeforeCheckIn === false && checkInTime !== null) {
      firstPossible = Math.max(firstPossible, checkInTime);
    }
    arrivalCheckInOnly = firstPossible >= latestFirst;
  }
  // The last activity must end by the ticket time minus the ride to the station and the safety margin.
  // A departure from 12:00 AM to 03:59 AM whose buffer crosses midnight puts hotel check-out/leave on Day N-1.
  const rawLeaveHotelBy = realDeparture
    ? realDeparture.at - transportBuffersFor(realDeparture.mode, rules).toStation - transportBuffersFor(realDeparture.mode, rules).safety - extraTransfer
    : null;
  const leavesPreviousNight = Boolean(realDeparture) && dayCount > 1 && realDeparture.at < 240 && rawLeaveHotelBy < 0;
  const prevDayLeaveBy = leavesPreviousNight ? Math.max(0, 1440 + rawLeaveHotelBy) : null;
  const leaveHotelBy = realDeparture ? (leavesPreviousNight ? 0 : Math.max(0, rawLeaveHotelBy)) : null;

  const meals = settings.meals.enabled === false ? [] : MEAL_KEYS.map((key) => {
    const meal = settings.meals[key];
    const start = parseMinutes(meal.start);
    const minutes = Number(meal.minutes);
    return start === null || !(minutes > 0) ? null : { ...meal, key, start, end: start + minutes };
  }).filter(Boolean);
  const lunch = meals.find((meal) => meal.key === "lunch");

  const seenPlaceNames = new Set();
  const selectedActivityKeys = Array.isArray(selectedActivities)
    ? new Set(resolvePlaceActivityKeys(destination, selectedActivities)) : null;
  const places = (Array.isArray(planner?.places) ? planner.places : []).filter((place) => {
    if (selectedActivityKeys && !selectedActivityKeys.has(String(place.id || place.name || "")) &&
      !(place.activities || []).some((item) => selectedActivityKeys.has(`${place.id}:${item.id}`))) return false;
    const key = String(place.name || "").trim().toLowerCase();
    if (!key || seenPlaceNames.has(key)) return false;
    seenPlaceNames.add(key);
    return true;
  }).map((place) => {
    const placeId = String(place.id || place.name || "");
    const selectedForPlace = selectedActivityKeys && !selectedActivityKeys.has(placeId)
      ? (place.activities || []).filter((item) => selectedActivityKeys.has(`${placeId}:${item.id}`)) : [];
    const hours = Number(place.durationHours) > 0 ? Number(place.durationHours) : Number(settings.defaultDurationHours) || 2;
    // Times come from the scheduler: best time of day + opening hours decide the window, and the
    // legacy `startTime` / saved pins are not used (the admin editor names this out loud).
    return { ...place, bestTimeOfDay: placeBestTime(place), selectedForPlace, length: Math.round(hours * 60), pin: null };
  });
  const offered = (Array.isArray(planner?.interests) ? planner.interests : []).map((item) => item.name);
  // the client's pick order of interests
  const picked = [...new Set(interests)].filter((name) => offered.includes(name));
  const useAll = !picked.length && !selectedActivityKeys && settings.noInterests === "allPlaces";

  const isLatePlace = (place) => place.bestTimeOfDay === "Evening" || place.bestTimeOfDay === "Night";
  const hasLatePlaces = places.some((place) => isLatePlace(place) && (useAll || picked.includes(place.interest)));
  const eveningEndSetting = parseMinutes(timing.eveningEndsAt) ?? 23 * 60;
  const windows = Array.from({ length: dayCount }, (_, index) => {
    // days before an overnight arrival are travel days
    if (realArrival && index < arrivalIndex) return null;
    if (leavesPreviousNight && index === dayCount - 1) return null;
    const isArrivalDay = realArrival ? index === arrivalIndex : index === 0;
    if (isArrivalDay && (realArrival ? arrivalCheckInOnly : day1.mode === "checkInOnly")) return null;
    const from = isArrivalDay
      ? (realArrival ? Math.max(firstPossible, dayStart) : Math.max(day1.start, day1.arrivesAt))
      : dayStart;
    const isLast = index === dayCount - 1;
    const isPrevNightDeparture = leavesPreviousNight && index === dayCount - 2;
    const dayLimit = isPrevNightDeparture ? prevDayLeaveBy
      : isLast ? (realDeparture ? leaveHotelBy : leaveMin)
      : null;
    const until = dayLimit !== null ? Math.min(dayEnd, dayLimit) : dayEnd;
    const eveningUntil = dayLimit !== null
      ? Math.min(Math.max(until, eveningEndSetting), dayLimit)
      : Math.max(until, eveningEndSetting);
    const effectiveEnd = (realArrival || hasLatePlaces) ? Math.max(until, eveningUntil) : until;
    return from < effectiveEnd ? { from, until, eveningUntil } : null;
  });
  const plan = windows.map(() => []);

  // The pinned time when it is free, else the earliest free time in the window (null when there is none).
  // `avoid` is the meals an activity may not overlap; evening/night places on extended evening windows also skip dinner.
  const avoidFor = (place, day) => (isLatePlace(place) && day && day.eveningUntil > day.until ? meals : lunch ? [lunch] : []);
  const findStart = (place, { from, until }, chosen, avoid = lunch ? [lunch] : []) => {
    const free = (start) => start >= from && start + place.length <= until &&
      avoid.every((meal) => !(start < meal.end && start + place.length > meal.start)) &&
      chosen.every((other) => start >= other.end + gap || start + place.length + gap <= other.start);
    if (place.pin !== null && free(place.pin)) return place.pin;
    return [from, ...avoid.map((meal) => meal.end), ...chosen.map((other) => other.end + gap)]
      .filter((start) => start !== undefined).sort((a, b) => a - b).find(free) ?? null;
  };
  const fill = (index, queue, target) => {
    const chosen = plan[index];
    const day = windows[index];
    for (let i = 0; i < queue.length && chosen.length < target;) {
      const window = placeWindow(queue[i], day, timing);
      const start = window ? findStart(queue[i], window, chosen, avoidFor(queue[i], day)) : null;
      if (start === null) {
        i += 1;
      } else {
        const [place] = queue.splice(i, 1);
        chosen.push({ ...place, start, end: start + place.length });
      }
    }
  };

  // Round-robin: one place of each interest in turn. Places too long for every day go last,
  // so they do not cost their interest its turn.
  const fitsSomewhere = (place) => windows.some((window) => {
    const own = placeWindow(place, window, timing);
    return Boolean(own) && findStart(place, own, [], avoidFor(place, window)) !== null;
  });
  const groups = (useAll ? offered : picked).map((name) => places.filter((place) => place.interest === name)
    .sort((a, b) => Number(fitsSomewhere(b)) - Number(fitsSomewhere(a))));
  const rounds = Math.max(0, ...groups.map((group) => group.length));
  const all = Array.from({ length: rounds }, (_, round) => groups.map((group) => group[round]).filter(Boolean)).flat();

  const queue = [...all];
  const usable = windows.map((window, index) => index)
    .filter((index) => windows[index] && all.some((place) => {
      const own = placeWindow(place, windows[index], timing);
      return Boolean(own) && findStart(place, own, [], avoidFor(place, windows[index])) !== null;
    }));
  usable.forEach((index, done) => fill(index, queue, Math.min(perDay, Math.ceil(queue.length / (usable.length - done)))));
  // a short day may not have taken its share: give the rest to days that still have room
  usable.forEach((index) => fill(index, queue, perDay));
  const result = plan.map((chosen, index) => {
    const isArrivalDay = realArrival ? index === arrivalIndex : index === 0;
    const isLast = index === dayCount - 1;
    const isPrevNightDeparture = leavesPreviousNight && index === dayCount - 2;
    const dayNotes = [];
    const travelDay = Boolean(realArrival) && index < arrivalIndex;
    const arrives = travelDay || (leavesPreviousNight && isLast) ? 24 * 60
      : isArrivalDay && realArrival ? realArrival.at : isArrivalDay ? day1.arrivesAt : 0;
    const leaves = isPrevNightDeparture ? prevDayLeaveBy
      : isLast && realDeparture ? leaveHotelBy : isLast ? leaveMin : 24 * 60;
    const rows = chosen.map((place) => ({
      at: place.start,
      time: formatMinutes(place.start),
      title: place.name,
      text: [place.description, ...place.selectedForPlace.map((item) => `${item.name} (₹${Number(item.costPerPerson) || 0} per person)`),
        selectedActivityKeys?.has(String(place.id || place.name || "")) && Number(place.entryCostPerPerson) > 0
          ? `Entry ₹${Number(place.entryCostPerPerson)} per person.` : ""]
        .filter(Boolean).join(" "),
      image: "",
    }));
    meals.filter((meal) => meal.start >= arrives && meal.end <= leaves).forEach((meal) => {
      rows.push({ at: meal.start, time: formatMinutes(meal.start), title: meal.title, text: meal.text, image: "" });
    });
    if (isArrivalDay && realArrival) {
      // Why the day starts when it does: the ticket, the ride to the hotel and a rest.
      const transfer = transportBuffersFor(realArrival.mode, rules).toHotel + extraTransfer;
      const by = realArrival.mode ? ` by ${realArrival.mode.toLowerCase()}` : "";
      rows.push({ at: realArrival.at, time: formatMinutes(realArrival.at), title: "Arrival",
        text: dayCount === 1
          ? `You arrive${by} at ${formatMinutes(realArrival.at)}. Transfer takes about ${transfer} minutes.`
          : `You arrive${by} at ${formatMinutes(realArrival.at)}. Transfer to the hotel takes about ${transfer} minutes.`,
        image: "" });
      if (dayCount > 1) {
        const checkInAt = checkInTime !== null && checkInTime >= realArrival.at ? checkInTime : null;
        const atHotel = realArrival.at + transfer;
        if (arrivalCheckInOnly) {
          // Check-in at 1 AM belongs to the next calendar day, so the note explains it instead of a row.
          if (firstPossible < 24 * 60) {
            rows.push({ at: (checkInAt ?? firstPossible) - 0.1, time: formatMinutes(checkInAt ?? firstPossible), title: "Check-in and rest",
              text: settings.arrival.text || "Check in, leave your luggage and rest at the hotel.", image: "" });
          }
          const nextPlan = plan[index + 1] || [];
          dayNotes.push(realArrivalNote(realArrival, dayCount, index,
            nextPlan.length ? Math.min(...nextPlan.map((place) => place.start)) : dayStart));
        } else if (checkInAt !== null) {
          rows.push({ at: checkInAt - 0.1, time: formatMinutes(checkInAt), title: "Check-in",
            text: `Rooms are ready from ${formatMinutes(checkInAt)}. Sightseeing can start at ${formatMinutes(firstPossible)}.`, image: "" });
        } else {
          rows.push({ at: atHotel + 0.1, time: formatMinutes(atHotel), title: "Luggage drop and rest",
            text: `Leave your bags at the hotel and rest for ${rest} minutes before the first activity.`, image: "" });
        }
      } else if (arrivalCheckInOnly) {
        dayNotes.push(`You arrive at ${formatMinutes(realArrival.at)}, so there is no time for activities on a 1-day trip.`);
      }
    } else if (index === 0 && !realArrival) {
      const checkIn = parseMinutes(settings.arrival.checkInTime);
      const text = [settings.arrival.text, checkIn === null ? "" : `Hotel check-in from ${formatMinutes(checkIn)}`]
        .filter(Boolean).join(" ");
      rows.push({ at: day1.arrivesAt - 0.5, time: formatMinutes(day1.arrivesAt), title: settings.arrival.title, text, image: "" });
    }
    if (travelDay) {
      if (arrivesAfterTrip) {
        if (index === 0) {
          dayNotes.push(`Your ${realArrival.mode ? realArrival.mode.toLowerCase() : "transport"} arrives on Day ${rawArrivalOffset + 1}, which is after this ${dayCount}-day trip ends.`);
        }
      } else {
        dayNotes.push(`You arrive by ${realArrival.mode || "transport"} on Day ${arrivalIndex + 1}, so this day has no activities.`);
      }
    }
    const addCheckOutAndLeaveRows = (targetLeave) => {
      const buffers = transportBuffersFor(realDeparture.mode, rules);
      const lastEnd = chosen.length ? Math.max(...chosen.map((place) => place.end)) : 0;
      const checkOutMinutes = Math.max(0, Number(timing.checkOutMinutes) || 0);
      const ruleCheckOut = Math.max(0, Math.min(Math.max(0, targetLeave - 1), Math.max(lastEnd, targetLeave - checkOutMinutes)));
      const hotelCheckOutMin = parseMinutes(timing.hotelCheckOutTime);
      const hasHotelCheckOut = hotelCheckOutMin !== null;
      const checkOutAt = hasHotelCheckOut ? Math.max(0, Math.min(hotelCheckOutMin, ruleCheckOut)) : ruleCheckOut;
      const checkOutText = hasHotelCheckOut
        ? "Check out of your room and settle the bill. Your luggage can stay with the hotel until you leave."
        : (settings.departure.text || "Check out of your room and settle the bill.");
      rows.push({ at: checkOutAt - 0.2, time: formatMinutes(checkOutAt), title: "Check-out", text: checkOutText, image: "" });
      rows.push({ at: targetLeave - 0.1, time: formatMinutes(targetLeave), title: "Leave the hotel",
        text: `Allow ${buffers.toStation} minutes to the ${realDeparture.mode ? realDeparture.mode.toLowerCase() : "transport"} terminal plus a ${buffers.safety}-minute safety margin.`, image: "" });
    };
    if (isPrevNightDeparture && realDeparture) {
      addCheckOutAndLeaveRows(prevDayLeaveBy);
    }
    if (isLast && realDeparture) {
      const buffers = transportBuffersFor(realDeparture.mode, rules);
      const departureTitle = !settings.departure.title || settings.departure.title === DEFAULT_SCHEDULE.departure.title
        ? "Departure"
        : settings.departure.title;
      if (dayCount === 1) {
        rows.push({ at: leaveHotelBy - 0.1, time: formatMinutes(leaveHotelBy), title: "Head to the station",
          text: `Allow ${buffers.toStation} minutes to the ${realDeparture.mode ? realDeparture.mode.toLowerCase() : "transport"} terminal plus a ${buffers.safety}-minute safety margin.`, image: "" });
      } else if (!leavesPreviousNight) {
        addCheckOutAndLeaveRows(leaveHotelBy);
      }
      rows.push({ at: realDeparture.at, time: formatMinutes(realDeparture.at), title: departureTitle,
        text: `Your ${realDeparture.mode ? realDeparture.mode.toLowerCase() : "transport"} leaves at ${formatMinutes(realDeparture.at)}.`, image: "" });
      if (leavesPreviousNight) {
        dayNotes.push(`Your ${realDeparture.mode ? realDeparture.mode.toLowerCase() : "transport"} leaves at ${formatMinutes(realDeparture.at)} in the early hours of Day ${dayCount}, so check-out and hotel departure are on Day ${dayCount - 1} (${formatMinutes(prevDayLeaveBy)}).`);
      } else if (!chosen.length && !windows[index] && !(dayCount === 1 && arrivalCheckInOnly)) {
        dayNotes.push(`Your return leaves at ${formatMinutes(realDeparture.at)}, so there is no time for activities on the last day.`);
      }
    } else if (isLast) {
      rows.push({ at: leaveMin + 0.5, time: formatMinutes(leaveMin), title: settings.departure.title, text: settings.departure.text, image: "" });
    }
    if (!chosen.length && windows[index] && (!(isLast && realDeparture) || isArrivalDay)) {
      const freeAt = windows[index].from;
      rows.push({ at: freeAt, time: formatMinutes(freeAt), title: settings.freeTime.title, text: settings.freeTime.text, image: "" });
    }
    rows.sort((a, b) => a.at - b.at);
    const names = [...new Set(chosen.map((place) => place.interest))].join(" & ");
    const title = String(settings.dayTitlePattern || "Day {n}")
      .replace("{n}", String(index + 1)).replace("{interest}", names)
      .replace(/[\s:-]+$/, "").trim() || `Day ${index + 1}`;
    const schedule = rows.map((row) => ({
      time: row.time,
      title: row.title,
      text: row.text,
      image: row.image,
      icon: row.icon,
    }));
    const legacyNote = index === 0 && !realArrival && day1.mode === "checkInOnly"
      ? dayOneNote(arrivalSlot, dayCount, dayStart) : "";
    const note = [...dayNotes, legacyNote].filter(Boolean).join(" ");
    return { day: index + 1, title, places: [], activityCount: chosen.length, schedule, ...(note ? { note } : {}) };
  });
  // when the client picked nothing, there is nothing of theirs to report
  const unscheduled = useAll ? [] : queue.map(({ id, name, interest }) => ({ id, name, interest }));
  const notes = result.flatMap((day, index) => (day.note ? [{ type: index === 0 ? "day1" : "day", text: day.note }] : []));
  const canAddDays = dayCount < (Number(planner?.maxDays) || Infinity);
  if (unscheduled.length) {
    notes.push({
      type: "info",
      text: `Your selected interests are saved. This ${dayCount}-day plan schedules ${all.length - unscheduled.length} of ${all.length} places; the rest stay unscheduled because of arrival, departure, meal breaks and activity durations.${canAddDays ? " Add a day to fit more." : ""}`,
    });
  }
  picked.filter((name) => !plan.some((chosen) => chosen.some((place) => place.interest === name))).forEach((name) => {
    const text = !places.some((place) => place.interest === name)
      ? `${name} has no places to schedule yet.`
      : `No places from ${name} fit this trip. ${canAddDays ? "Add a day or choose" : "Choose"} fewer interests.`;
    notes.push({ type: "warning", text });
  });
  return { days: result, unscheduled, notes };
}

// The plan plus what did not fit and the messages for the client.
// `context` (optional) carries the real tickets, party and travel arrangement from tripScheduleContext();
// without it the old slot and leave-by rules run unchanged.
export function generateTripSchedule(destination, days, interests = [], rules = {}, timeOfDay, selectedActivities, context) {
  if (destination?.planner?.schedule?.enabled === true) {
    return generateAutoPlan(destination, days, interests, rules, timeOfDay, selectedActivities, context);
  }
  return { days: generateTripPlan(destination, days, interests, rules, timeOfDay, selectedActivities, context), unscheduled: [], notes: [] };
}

export function generateTripPlan(destination, days, interests = [], rules = {}, timeOfDay, selectedActivities, context) {
  const planner = destination?.planner;
  if (planner?.schedule?.enabled === true) return generateAutoPlan(destination, days, interests, rules, timeOfDay, selectedActivities, context).days;
  const enabledSlots = (rules.timeSlots || DEFAULT_PLANNER_RULES.timeSlots)
    .filter((slot) => slot.enabled);
  const arrivalSlot = enabledSlots.find((slot) => slot.id === timeOfDay) || enabledSlots[0];
  const startAt = slotStartMinutes(arrivalSlot);
  const selectedActivityKeys = Array.isArray(selectedActivities) ? new Set(selectedActivities.map(String)) : null;
  const places = Array.isArray(planner?.places)
    ? planner.places.filter((place) => selectedActivityKeys
      ? selectedActivityKeys.has(String(place.id || place.name || ""))
      : interests.includes(place.interest))
    : [];
  const dayCount = Math.max(0, Number(days) || 0);
  let nextPlaceIndex = 0;
  const usedActivityTitles = new Set();

  return Array.from({ length: dayCount }, (_, index) => {
    const written = selectedActivityKeys ? null : adminDay(planner, index + 1);
    const schedules = written
      ? written.activities.map((activity) => ({
          time: activity.time || "",
          title: activity.title,
          text: activity.text || "",
          image: activity.image || "",
            }))
      : Array.from({ length: Math.min(enabledSlots.length, places.length - nextPlaceIndex) }, (_, placeIndex) => {
          const place = places[nextPlaceIndex++];
          return {
            time: formatMinutes(slotStartMinutes(enabledSlots[placeIndex])),
            title: place.name,
            text: `Explore ${place.name}.`,
            image: place.image || "",
          };
        });
    const uniqueSchedules = schedules.filter((activity) => {
      const key = String(activity.title || "").trim().toLowerCase();
      if (!key || usedActivityTitles.has(key)) return false;
      usedActivityTitles.add(key);
      return true;
    });
    const filteredSchedule = uniqueSchedules.filter((activity) => {
      const hour = activityHour(activity.time);
      if (hour === null) return true;
      const isArrivalDay = index === 0;
      const isDepartureDay = index === dayCount - 1;
      const at = parseMinutes(activity.time) ?? hour * 60;
      if (isArrivalDay && isDepartureDay) return at >= startAt;
      if (isArrivalDay && at < startAt) return false;
      if (isDepartureDay && at >= startAt) return false;
      return true;
    });

    if (written) {
      return {
        day: index + 1,
        title: written.title || `Day ${index + 1}`,
        places: [],
        activityCount: filteredSchedule.length,
        schedule: filteredSchedule,
      };
    }

    return {
      day: index + 1,
      title: `Day ${index + 1}`,
      places: [],
      activityCount: filteredSchedule.length,
      schedule: filteredSchedule,
    };
  });
}


// scheduleDefaults: the default values of the admin-controlled auto schedule (planner.schedule); the editor and the generator both read these.
export const DEFAULT_SCHEDULE = {
  enabled: false,
  activitiesPerDay: 3,
  gapMinutes: 30,
  mixInterests: true,
  whenPlacesRunOut: "freeTime",
  noInterests: "allPlaces",
  dayTitlePattern: "Day {n}",
  defaultDurationHours: 2,
  dayStart: "10:00 AM",
  dayEnd: "06:00 PM",
  meals: {
    enabled: true,
    breakfast: { title: "Breakfast", start: "08:00 AM", minutes: 45, text: "At your hotel" },
    lunch: { title: "Lunch", start: "01:00 PM", minutes: 60, text: "Local lunch break" },
    dinner: { title: "Dinner", start: "08:00 PM", minutes: 60, text: "Dinner at your hotel" },
  },
  arrival: { title: "Arrival and check-in", text: "", checkInTime: "" },
  departure: { title: "Check-out and departure", text: "", leaveByHour: 12 },
  freeTime: { title: "Free time", text: "Relax or explore at your own pace" },
  // Real-ticket handling. All optional: a destination without these uses the defaults below.
  timing: {
    // Yes = drop the luggage and look around before the room is ready.
    allowBeforeCheckIn: true,
    // A first activity after this time makes Day 1 a check-in and rest day.
    latestFirstActivity: "08:00 PM",
    // Rest at the hotel after the transfer, before the first activity.
    restMinutes: 45,
    // Added to every transfer for this destination (remote places).
    extraTransferMinutes: 0,
    // Time spent checking out before leaving the hotel on the last day.
    checkOutMinutes: 30,
    // Optional fixed hotel check-out time (empty = checkOutMinutes before leaving).
    hotelCheckOutTime: "",
    eveningStartsAt: "05:00 PM",
    nightStartsAt: "09:00 PM",
    eveningEndsAt: "11:00 PM",
  },
};

export const MEAL_KEYS = ["breakfast", "lunch", "dinner"];

// Settings of a destination with every missing value filled from the defaults.
export function scheduleSettings(planner) {
  const saved = planner?.schedule && typeof planner.schedule === "object" ? planner.schedule : {};
  return {
    ...DEFAULT_SCHEDULE,
    ...saved,
    arrival: { ...DEFAULT_SCHEDULE.arrival, ...(saved.arrival || {}) },
    departure: { ...DEFAULT_SCHEDULE.departure, ...(saved.departure || {}) },
    freeTime: { ...DEFAULT_SCHEDULE.freeTime, ...(saved.freeTime || {}) },
    timing: { ...DEFAULT_SCHEDULE.timing, ...(saved.timing || {}) },
    meals: {
      enabled: saved.meals?.enabled !== false,
      ...Object.fromEntries(MEAL_KEYS.map((key) =>
        [key, { ...DEFAULT_SCHEDULE.meals[key], ...(saved.meals?.[key] || {}) }])),
    },
  };
}


// The live example under the arrival and departure settings: what these numbers do to a sample trip.
export function arrivalDepartureExample(rules, planner, options = {}) {
  const settings = scheduleSettings(planner);
  const timing = settings.timing;
  const mode = options.mode || "Bus";
  const buffers = transportBuffersFor(mode, rules);
  const extra = Math.max(0, Number(timing.extraTransferMinutes) || 0);
  const rest = Math.max(0, Number(timing.restMinutes) || 0);
  const dayStart = parseMinutes(settings.dayStart) ?? 10 * 60;
  const latest = parseMinutes(timing.latestFirstActivity) ?? 20 * 60;
  const arrival = parseMinutes(options.arrivalTime || "02:00 PM");
  const departure = parseMinutes(options.departureTime || "06:00 PM");
  let firstPossible = roundUpMinutes(arrival + buffers.toHotel + extra + rest, 15);
  const checkIn = parseMinutes(settings.arrival.checkInTime);
  if (timing.allowBeforeCheckIn === false && checkIn !== null) firstPossible = Math.max(firstPossible, checkIn);
  const leaveHotelBy = departure - buffers.toStation - extra - buffers.safety;
  return {
    mode,
    arrivalLine: firstPossible >= latest
      ? `Guests arrive ${formatMinutes(arrival)}. The first free moment (${formatMinutes(firstPossible)}) is after the latest start, so Day 1 is check-in only.`
      : `Guests arrive ${formatMinutes(arrival)}, first activity ${formatMinutes(firstPossible)}.`,
    departureLine: leaveHotelBy <= dayStart
      ? `Guests depart ${formatMinutes(departure)}. There is no time for activities on the last day.`
      : `Guests depart ${formatMinutes(departure)}, last activity ends ${formatMinutes(leaveHotelBy)}.`,
  };
}

// scheduleSamples: pure sample-place defaults for testing an admin planner without overwriting entered values.

const DURATIONS = [1.5, 2, 2.5];
const CATEGORY_NAMES = {
  beaches: ["Golden Shore", "Quiet Cove", "Sunset Beach", "Palm Coast Walk", "Hidden Bay"],
  nature: ["Nature Trail", "Scenic Overlook", "Forest Reserve", "Waterfall Path", "Lakeside Walk"],
  culture: ["Heritage Walk", "Historic Landmark", "Local Museum", "Old Town Quarter", "Community Arts Centre"],
  adventure: ["Adventure Trail", "Riverside Activity Point", "Hilltop Viewpoint", "Outdoor Activity Base", "Scenic Trek Route"],
  shopping: ["Local Craft Market", "Central Bazaar", "Handicraft Lane", "Weekend Market", "Artisan Workshop"],
  relaxation: ["Garden Retreat", "Riverside Promenade", "Quiet Viewpoint", "Wellness Garden", "Peaceful Picnic Point"],
  sightseeing: ["City Viewpoint", "Historic District", "Scenic Lookout", "Landmark Square", "Old Town Walk"],
};
const DESTINATION_NAMES = {
  goa: {
    beaches: ["Palolem Beach", "Agonda Beach", "Calangute Beach", "Morjim Beach", "Colva Beach"],
    nature: ["Salim Ali Bird Sanctuary", "Dudhsagar Falls", "Netravali Wildlife Sanctuary", "Cotigao Wildlife Sanctuary", "Chorao Island Mangroves"],
    culture: ["Basilica of Bom Jesus", "Se Cathedral", "Reis Magos Fort", "Church of St Cajetan", "Museum of Goa"],
    adventure: ["Grande Island Snorkelling Point", "Dudhsagar Trek Trail", "Mandovi River Kayak Launch", "Calangute Water Sports Centre", "Mhadei River Rafting Point"],
    shopping: ["Mapusa Friday Market", "Anjuna Flea Market", "Panjim Market", "Margao Municipal Market", "Calangute Market Square"],
    relaxation: ["Dona Paula Promenade", "Arambol Sweet Water Lake", "South Goa Coastal Walk", "Miramar Beachfront Walk", "Benaulim Garden Retreat"],
    sightseeing: ["Fontainhas Heritage Quarter", "Chapora Fort Viewpoint", "Old Goa Church District", "Aguada Lighthouse Viewpoint", "Panjim Riverside Promenade"],
  },
  manali: {
    nature: ["Jogini Waterfall Trail", "Van Vihar Nature Park", "Hampta Valley Viewpoint", "Beas Kund Trail", "Great Himalayan National Park Gate"],
    culture: ["Manu Temple", "Naggar Castle", "Museum of Himachal Culture", "Hidimba Devi Temple Courtyard", "Gauri Shankar Temple"],
    adventure: ["Solang Valley Paragliding Point", "Beas River Rafting Launch", "Hampta Pass Trailhead", "Gulaba Snow Activity Point", "Old Manali Climbing Wall"],
    shopping: ["Old Manali Market", "Mall Road Handicraft Shops", "Bhuttico Weaving Centre", "Tibetan Market Manali", "Manu Market Lane"],
    relaxation: ["Vashisht Hot Springs", "Beas Riverside Walk", "Pine Forest Picnic Point", "Club House Gardens", "Naggar Valley Retreat"],
    sightseeing: ["Rohtang Pass Viewpoint", "Atal Tunnel North Portal", "Manali Gompa", "Naggar Castle Viewpoint", "Solang Valley Lookout"],
  },
  jaipur: {
    culture: ["Jantar Mantar", "Albert Hall Museum", "Gaitor Ki Chhatriyan", "Anokhi Museum of Hand Printing", "Govind Dev Ji Temple"],
    nature: ["Sisodia Rani Garden", "Central Park Jaipur", "Nahargarh Forest Trail", "Smriti Van", "Kanak Vrindavan Gardens"],
    adventure: ["Nahargarh Cycling Trail", "Amer Fort Zipline Base", "Jhalana Safari Gate", "Elefantastic Activity Park", "Nahargarh Trek Route"],
    shopping: ["Bapu Bazaar", "Tripolia Bazaar", "Johari Bazaar", "Kishanpole Bazaar", "Chandpole Market"],
    relaxation: ["Jal Mahal Lakeside Walk", "Kanak Vrindavan Garden", "Jawahar Circle Garden", "Central Park Rose Garden", "Maota Lake Promenade"],
    sightseeing: ["Patrika Gate", "Nahargarh Fort Viewpoint", "Panna Meena Ka Kund", "Galta Ji Temple Steps", "Hawa Mahal View Lane"],
  },
  kerala: {
    beaches: ["Kovalam Lighthouse Beach", "Marari Beach", "Cherai Beach", "Bekal Beach", "Payyambalam Beach"],
    nature: ["Eravikulam National Park", "Periyar Lake", "Kumarakom Bird Sanctuary", "Silent Valley View Trail", "Thattekad Bird Sanctuary"],
    culture: ["Fort Kochi Heritage Quarter", "Mattancherry Palace", "Kerala Folklore Museum", "Hill Palace Museum", "St Francis Church"],
    adventure: ["Thekkady Bamboo Rafting Point", "Munnar Mountain Trailhead", "Alappuzha Kayak Launch", "Wayanad Canopy Walk", "Vagamon Paragliding Point"],
    shopping: ["Broadway Market Kochi", "Munnar Tea Market", "Alleppey Spice Market", "Kozhikode SM Street", "Kochi Jew Town Lane"],
    relaxation: ["Kumarakom Lakeside Walk", "Varkala Cliff Promenade", "Marari Coastal Retreat", "Munnar Tea Garden Rest Stop", "Kovalam Sunset Promenade"],
    sightseeing: ["Chinese Fishing Nets", "Alleppey Lighthouse", "Munnar Top Station", "Bekal Fort Viewpoint", "Edakkal Caves Path"],
  },
  rishikesh: {
    nature: ["Neer Garh Waterfall Trail", "Rajaji Forest Viewpoint", "Patna Waterfall Walk", "Ganga Valley Nature Path", "Phool Chatti Riverside Trail"],
    culture: ["Parmarth Niketan Ghat", "Triveni Ghat Evening Aarti", "Kunjapuri Temple Trail", "Bharat Mandir Courtyard", "Tera Manzil Temple"],
    adventure: ["Shivpuri Rafting Launch", "Brahmpuri Rafting Point", "Rishikesh Bungee Base", "Marine Drive Rafting Point", "Mohanchatti Zipline Base"],
    shopping: ["Ram Jhula Market", "Laxman Jhula Craft Lane", "Rishikesh Main Bazaar", "Swarg Ashram Book Shops", "Tapovan Cafe and Craft Street"],
    relaxation: ["Ganga Beach Riverside Walk", "Swarg Ashram Promenade", "Neamrana Ganga Retreat Viewpoint", "Parmarth Garden Walk", "Muni Ki Reti Riverside"],
    sightseeing: ["Ram Jhula", "Beatles Ashram Grounds", "Kunjapuri Sunrise Point", "Lakshman Jhula Viewpoint", "Ganga Aarti Riverside Steps"],
  },
};

const blank = (value) => value === undefined || value === null ||
  (typeof value === "string" && value.trim() === "");
const keyFor = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const slugFor = (value) => String(value || "destination").trim().toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "destination";
const categoryFor = (interest) => Object.keys(CATEGORY_NAMES).find((key) =>
  String(interest || "").toLowerCase().includes(key.slice(0, -1))
) || "";

function placeNames(interest, destinationName, destinationSlug) {
  const category = categoryFor(interest);
  const destinationPlaces = DESTINATION_NAMES[keyFor(destinationSlug)]?.[category];
  const names = destinationPlaces || CATEGORY_NAMES[category];
  if (names) return names.map((name) => destinationPlaces ? name : `${name} in ${destinationName}`);
  return [1, 2, 3].map((number) => `${interest} spot ${number}`);
}

export function generateSamplePlaces(planner = {}) {
  const destinationName = String(planner.name || planner.destinationName || "Destination").trim();
  const destinationSlug = planner.slug || planner.destinationSlug || destinationName;
  const places = (Array.isArray(planner.places) ? planner.places : []).map((place) => ({ ...place }));
  const interests = Array.isArray(planner.interests) ? planner.interests : [];
  const ids = new Set(places.map((place) => place.id));
  let nextId = 1;
  const nextPlaceId = () => {
    let id = `place-${slugFor(destinationSlug)}-${nextId}`;
    while (ids.has(id)) {
      nextId += 1;
      id = `place-${slugFor(destinationSlug)}-${nextId}`;
    }
    ids.add(id);
    nextId += 1;
    return id;
  };

  interests.forEach((interest) => {
    const ownPlaces = places.filter((place) => place.interest === interest.name);
    ownPlaces.forEach((place, index) => {
      if (blank(place.durationHours)) place.durationHours = DURATIONS[index % DURATIONS.length];
      if (blank(place.description)) {
        place.description = `Visit ${place.name || `${destinationName} ${interest}`} and enjoy this ${String(interest).toLowerCase()} experience.`;
      }
    });
    if (ownPlaces.length) return;

    const names = placeNames(interest.name, destinationName, destinationSlug);
    names.forEach((name, index) => {
      if (places.length >= 50) return;
      places.push({
        id: nextPlaceId(),
        name,
        interest: interest.name,
        description: `Visit ${name} and enjoy this ${String(interest.name).toLowerCase()} experience in ${destinationName}.`,
        durationHours: DURATIONS[index % DURATIONS.length],
        entryCostPerPerson: DEFAULT_ACTIVITY_ENTRY_COST,
      });
    });
  });

  return places;
}

// DEFAULT PLANNER INVENTORY FOR STARTER DESTINATIONS

const plannerDefaults = {
  "goa": {
    "enabled": true,
    "schedule": { "enabled": true, "activitiesPerDay": 3, "gapMinutes": 30, "mixInterests": true, "whenPlacesRunOut": "freeTime", "noInterests": "allPlaces", "dayTitlePattern": "Day {n}: {interest}", "defaultDurationHours": 2, "arrival": { "title": "Arrival and check-in", "text": "Settle in, freshen up and confirm check-in with your stay." }, "departure": { "title": "Check-out and departure", "text": "Pack up, check out and head to your onward journey.", "leaveByHour": 12 }, "freeTime": { "title": "Free time", "text": "Relax or explore at your own pace." } },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-goa-comfort-stay-1",
        "name": "Goa Comfort Stay",
        "type": "Hotel",
        "pricePerNight": 2500,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palm-breeze-resort-2",
        "name": "Palm Breeze Resort",
        "type": "Resort",
        "pricePerNight": 3500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-coconut-grove-retreat-3",
        "name": "Coconut Grove Retreat",
        "type": "Resort",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-bay-resort-4",
        "name": "Luxury Bay Resort",
        "type": "Resort",
        "pricePerNight": 7500,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-sea-pearl-boutique-resort-5",
        "name": "Sea Pearl Boutique Resort",
        "type": "Resort",
        "pricePerNight": 9000,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-goa-backpackers-hostel",
        "name": "Goa Backpackers Hostel",
        "type": "Hostel",
        "stars": 2,
        "pricePerPersonPerDay": 900,
        "rating": 4.1,
        "image": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-fontainhas-heritage-inn",
        "name": "Fontainhas Heritage Inn",
        "type": "Hotel",
        "stars": 3,
        "pricePerPersonPerDay": 2200,
        "rating": 4.3,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palmside-family-villa",
        "name": "Palmside Family Villa",
        "type": "Villa",
        "stars": 4,
        "pricePerPersonPerDay": 5200,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-scooter-local-bus-1",
        "mode": "Bus",
        "name": "Goa Intercity Bus",
        "price": 700,
        "priceType": "perPerson",
        "pickupId": "pune",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          { "id": "goa-bus-non-ac", "name": "Non-AC Seater", "price": 500, "priceType": "perPerson" },
          { "id": "goa-bus-ac-seater", "name": "AC Seater", "price": 900, "priceType": "perPerson" },
          { "id": "goa-bus-ac-sleeper", "name": "AC Sleeper", "price": 1400, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-rental-car-cab-2",
        "mode": "Car",
        "name": "Rental Car / Cab",
        "price": 1800,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "classes": [
          { "id": "goa-car-hatchback", "name": "Hatchback", "price": 1800, "priceType": "perPerson" },
          { "id": "goa-car-sedan", "name": "Sedan", "price": 2600, "priceType": "perPerson" },
          { "id": "goa-car-suv", "name": "SUV", "price": 3800, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 3000,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "classes": [
          { "id": "goa-cab-standard", "name": "Standard Cab", "price": 3000, "priceType": "perPerson" },
          { "id": "goa-cab-comfort", "name": "Comfort Cab", "price": 4200, "priceType": "perPerson" },
          { "id": "goa-cab-suv", "name": "Private SUV Cab", "price": 6000, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-flight",
        "mode": "Flight",
        "name": "Flights to Goa",
        "price": 5500,
        "priceType": "perPerson",
        "pickupId": "delhi",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          { "id": "goa-flight-economy", "name": "Economy", "price": 5500, "priceType": "perPerson" },
          { "id": "goa-flight-premium-economy", "name": "Premium Economy", "price": 9000, "priceType": "perPerson" },
          { "id": "goa-flight-business", "name": "Business", "price": 22000, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-flight-mumbai",
        "mode": "Flight",
        "name": "Mumbai to Goa Flight",
        "price": 3800,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "departTime": "07:15",
        "arriveTime": "08:30",
        "returnDepartTime": "19:30",
        "returnArriveTime": "20:45",
        "classes": [
          { "id": "goa-flight-bom-economy", "name": "Economy", "price": 3800, "returnPrice": 3800, "priceType": "perPerson" },
          { "id": "goa-flight-bom-business", "name": "Business", "price": 14500, "returnPrice": 14500, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-flight-bengaluru",
        "mode": "Flight",
        "name": "Bengaluru to Goa Flight",
        "price": 3400,
        "priceType": "perPerson",
        "pickupId": "bengaluru",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "departTime": "09:10",
        "arriveTime": "10:25",
        "returnDepartTime": "18:00",
        "returnArriveTime": "19:15",
        "classes": [
          { "id": "goa-flight-blr-economy", "name": "Economy", "price": 3400, "returnPrice": 3400, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-train",
        "mode": "Train",
        "name": "Trains to Goa",
        "price": 700,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          { "id": "goa-train-sleeper", "name": "Sleeper (SL)", "price": 700, "priceType": "perPerson" },
          { "id": "goa-train-3a", "name": "AC 3-Tier (3A)", "price": 1400, "priceType": "perPerson" },
          { "id": "goa-train-2a", "name": "AC 2-Tier (2A)", "price": 2100, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-bike",
        "mode": "Bike",
        "name": "Scooter and Bike Rental",
        "price": 600,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          { "id": "goa-bike-scooter", "name": "Scooter", "price": 600, "priceType": "perPerson" },
          { "id": "goa-bike-standard", "name": "Standard Bike", "price": 1000, "priceType": "perPerson" },
          { "id": "goa-bike-premium", "name": "Premium Bike", "price": 1800, "priceType": "perPerson" }
        ]
      },
      {
        "id": "transport-goa-local",
        "mode": "Local",
        "name": "Local Goa Transport",
        "price": 150,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          { "id": "goa-local-bus", "name": "Local Bus", "price": 150, "priceType": "perPerson" },
          { "id": "goa-local-auto", "name": "Auto Rickshaw", "price": 350, "priceType": "perPerson" },
          { "id": "goa-local-ferry", "name": "Ferry", "price": 100, "priceType": "perPerson" }
        ]
      }
    ],
    "interests": [
      {
        "id": "interest-beaches",
        "name": "Beaches",
      },
      {
        "id": "interest-water-sports",
        "name": "Water Sports",
      },
      {
        "id": "interest-nightlife",
        "name": "Nightlife",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-nature",
        "name": "Nature",
      }
    ],
    "places": [
      {
        "id": "place-baga-beach-1",
        "name": "Baga Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Baga Beach.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-candolim-beach-2",
        "name": "Candolim Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Candolim Beach.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-fort-aguada-3",
        "name": "Fort Aguada",
        "image": "",
        "interest": "Culture",
        "description": "Explore Fort Aguada.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 50
      },
      {
        "id": "place-anjuna-beach-4",
        "name": "Anjuna Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Anjuna Beach.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-dudhsagar-falls-5",
        "name": "Dudhsagar Falls",
        "image": "",
        "interest": "Nature",
        "description": "Explore Dudhsagar Falls.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 400
      },
      {
        "id": "place-chapora-fort-6",
        "name": "Chapora Fort",
        "image": "",
        "interest": "Culture",
        "description": "Explore Chapora Fort.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-baga-parasailing",
        "name": "Baga Beach Parasailing",
        "image": "",
        "interest": "Beaches",
        "description": "Try a parasailing flight with views of Goa's coastline.",
        "startTime": "04:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 1800
      },
      {
        "id": "place-goa-mandovi-cruise",
        "name": "Mandovi River Cruise",
        "image": "",
        "interest": "Nightlife",
        "description": "Take an evening cruise on the Mandovi River.",
        "startTime": "07:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 1200
      },
      {
        "id": "place-goa-spice-plantation",
        "name": "Spice Plantation Tour",
        "image": "",
        "interest": "Nature",
        "description": "Walk through a local spice plantation and learn about its crops.",
        "startTime": "10:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 900
      },
      {
        "id": "place-goa-jet-ski",
        "name": "Jet Ski Ride at Candolim Beach",
        "image": "",
        "interest": "Water Sports",
        "description": "Take a guided jet ski ride along the Candolim coast.",
        "startTime": "09:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 1500
      },
      {
        "id": "place-goa-dolphin-boat-trip",
        "name": "Dolphin-Watching Boat Trip",
        "image": "",
        "interest": "Water Sports",
        "description": "Join a dolphin-watching boat trip from Goa's coast.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 900
      },
      {
        "id": "place-goa-banana-boat",
        "name": "Banana Boat Ride at Calangute",
        "image": "",
        "interest": "Water Sports",
        "description": "Try a banana boat ride with a local operator at Calangute.",
        "startTime": "02:00 PM",
        "durationHours": 1,
        "entryCostPerPerson": 800
      },
      {
        "id": "place-goa-scuba-diving",
        "name": "Scuba Diving Excursion",
        "image": "",
        "interest": "Water Sports",
        "description": "Take a guided scuba-diving excursion from the Goa coast.",
        "startTime": "10:00 AM",
        "durationHours": 2.5,
        "entryCostPerPerson": 3500
      },
      {
        "id": "place-goa-windsurfing",
        "name": "Windsurfing Session",
        "image": "",
        "interest": "Water Sports",
        "description": "Try a beginner-friendly windsurfing session with an instructor.",
        "startTime": "03:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 1600
      }
    ]
  },
  "manali": {
    "enabled": true,
    "schedule": { "enabled": true, "activitiesPerDay": 3, "gapMinutes": 30, "mixInterests": true, "whenPlacesRunOut": "freeTime", "noInterests": "allPlaces", "dayTitlePattern": "Day {n}: {interest}", "defaultDurationHours": 2, "arrival": { "title": "Arrival and check-in", "text": "Settle in, freshen up and confirm check-in with your stay." }, "departure": { "title": "Check-out and departure", "text": "Pack up, check out and head to your onward journey.", "leaveByHour": 12 }, "freeTime": { "title": "Free time", "text": "Relax or explore at your own pace." } },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-mountain-view-hotel-1",
        "name": "Mountain View Hotel",
        "type": "Hotel",
        "pricePerNight": 2200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-snow-valley-resort-2",
        "name": "Snow Valley Resort",
        "type": "Resort",
        "pricePerNight": 3500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-himalayan-retreat-3",
        "name": "Himalayan Retreat",
        "type": "Resort",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-mountain-resort-4",
        "name": "Luxury Mountain Resort",
        "type": "Resort",
        "pricePerNight": 7000,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-pine-valley-retreat-5",
        "name": "Pine Valley Retreat",
        "type": "Resort",
        "pricePerNight": 8500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-local-bus-shared-cab-1",
        "mode": "Bus",
        "name": "Local Bus / Shared Cab",
        "price": 700,
        "priceType": "perDay"
      },
      {
        "id": "transport-rental-car-shared-cab-2",
        "mode": "Car",
        "name": "Rental Car / Shared Cab",
        "price": 1600,
        "priceType": "perDay"
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 2800,
        "priceType": "perDay"
      }
    ],
    "interests": [
      {
        "id": "interest-mountains",
        "name": "Mountains",
      },
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-food",
        "name": "Food",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      }
    ],
    "places": [
      {
        "id": "place-solang-valley-1",
        "name": "Solang Valley",
        "image": "",
        "interest": "Adventure",
        "description": "Explore Solang Valley.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-mall-road-2",
        "name": "Mall Road",
        "image": "",
        "interest": "Shopping",
        "description": "Explore Mall Road.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-hadimba-temple-3",
        "name": "Hadimba Temple",
        "image": "",
        "interest": "Culture",
        "description": "Explore Hadimba Temple.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-old-manali-4",
        "name": "Old Manali",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Old Manali.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-atal-tunnel-5",
        "name": "Atal Tunnel",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Atal Tunnel.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-vashisht-hot-springs-6",
        "name": "Vashisht Hot Springs",
        "image": "",
        "interest": "Relaxation",
        "description": "Explore Vashisht Hot Springs.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      }
    ]
  },
  "jaipur": {
    "enabled": true,
    "schedule": { "enabled": true, "activitiesPerDay": 3, "gapMinutes": 30, "mixInterests": true, "whenPlacesRunOut": "freeTime", "noInterests": "allPlaces", "dayTitlePattern": "Day {n}: {interest}", "defaultDurationHours": 2, "arrival": { "title": "Arrival and check-in", "text": "Settle in, freshen up and confirm check-in with your stay." }, "departure": { "title": "Check-out and departure", "text": "Pack up, check out and head to your onward journey.", "leaveByHour": 12 }, "freeTime": { "title": "Free time", "text": "Relax or explore at your own pace." } },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-pink-city-hotel-1",
        "name": "Pink City Hotel",
        "type": "Hotel",
        "pricePerNight": 2000,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-heritage-stay-2",
        "name": "Royal Heritage Stay",
        "type": "Hotel",
        "pricePerNight": 3200,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-rajputana-palace-3",
        "name": "Rajputana Palace",
        "type": "Hotel",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-luxury-haveli-4",
        "name": "Royal Luxury Haveli",
        "type": "Resort",
        "pricePerNight": 6500,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-pink-palace-5",
        "name": "Royal Pink Palace",
        "type": "Resort",
        "pricePerNight": 8000,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-auto-local-bus-1",
        "mode": "Bus",
        "name": "Auto / Local Bus",
        "price": 600,
        "priceType": "perDay"
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1500,
        "priceType": "perDay"
      },
      {
        "id": "transport-private-premium-cab-3",
        "mode": "Car",
        "name": "Private Premium Cab",
        "price": 2500,
        "priceType": "perDay"
      }
    ],
    "interests": [
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      },
      {
        "id": "interest-food",
        "name": "Food",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      }
    ],
    "places": [
      {
        "id": "place-amber-fort-1",
        "name": "Amber Fort",
        "image": "",
        "interest": "Culture",
        "description": "Explore Amber Fort.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-hawa-mahal-2",
        "name": "Hawa Mahal",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Hawa Mahal.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-city-palace-3",
        "name": "City Palace",
        "image": "",
        "interest": "Culture",
        "description": "Explore City Palace.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jal-mahal-4",
        "name": "Jal Mahal",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Jal Mahal.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-johari-bazaar-5",
        "name": "Johari Bazaar",
        "image": "",
        "interest": "Shopping",
        "description": "Explore Johari Bazaar.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      }
    ]
  },
  "kerala": {
    "enabled": true,
    "schedule": { "enabled": true, "activitiesPerDay": 3, "gapMinutes": 30, "mixInterests": true, "whenPlacesRunOut": "freeTime", "noInterests": "allPlaces", "dayTitlePattern": "Day {n}: {interest}", "defaultDurationHours": 2, "arrival": { "title": "Arrival and check-in", "text": "Settle in, freshen up and confirm check-in with your stay." }, "departure": { "title": "Check-out and departure", "text": "Pack up, check out and head to your onward journey.", "leaveByHour": 12 }, "freeTime": { "title": "Free time", "text": "Relax or explore at your own pace." } },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-kerala-comfort-hotel-1",
        "name": "Kerala Comfort Hotel",
        "type": "Hotel",
        "pricePerNight": 2200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-backwater-retreat-2",
        "name": "Backwater Retreat",
        "type": "Resort",
        "pricePerNight": 3800,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palm-lake-resort-3",
        "name": "Palm Lake Resort",
        "type": "Resort",
        "pricePerNight": 4800,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-backwater-villa-4",
        "name": "Luxury Backwater Villa",
        "type": "Villa",
        "pricePerNight": 7500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-emerald-backwater-resort-5",
        "name": "Emerald Backwater Resort",
        "type": "Resort",
        "pricePerNight": 9000,
        "rating": 4.9,
        "image": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-local-bus-1",
        "mode": "Bus",
        "name": "Local Bus",
        "price": 600,
        "priceType": "perDay"
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1700,
        "priceType": "perDay"
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 3000,
        "priceType": "perDay"
      }
    ],
    "interests": [
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-beaches",
        "name": "Beaches",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-food",
        "name": "Food",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      }
    ],
    "places": [
      {
        "id": "place-munnar-1",
        "name": "Munnar",
        "image": "",
        "interest": "Nature",
        "description": "Explore Munnar.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-alleppey-backwaters-2",
        "name": "Alleppey Backwaters",
        "image": "",
        "interest": "Nature",
        "description": "Explore Alleppey Backwaters.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-varkala-beach-3",
        "name": "Varkala Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Varkala Beach.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-tea-gardens-4",
        "name": "Tea Gardens",
        "image": "",
        "interest": "Nature",
        "description": "Explore Tea Gardens.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kathakali-show-5",
        "name": "Kathakali Show",
        "image": "",
        "interest": "Culture",
        "bestTimeOfDay": "Evening",
        "description": "Explore Kathakali Show.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      }
    ]
  },
  "rishikesh": {
    "enabled": true,
    "schedule": { "enabled": true, "activitiesPerDay": 3, "gapMinutes": 30, "mixInterests": true, "whenPlacesRunOut": "freeTime", "noInterests": "allPlaces", "dayTitlePattern": "Day {n}: {interest}", "defaultDurationHours": 2, "arrival": { "title": "Arrival and check-in", "text": "Settle in, freshen up and confirm check-in with your stay." }, "departure": { "title": "Check-out and departure", "text": "Pack up, check out and head to your onward journey.", "leaveByHour": 12 }, "freeTime": { "title": "Free time", "text": "Relax or explore at your own pace." } },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-riverside-hostel-1",
        "name": "Riverside Hostel",
        "type": "Hotel",
        "pricePerNight": 1200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-ganga-view-hotel-2",
        "name": "Ganga View Hotel",
        "type": "Hotel",
        "pricePerNight": 2500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-riverfront-resort-3",
        "name": "Riverfront Resort",
        "type": "Resort",
        "pricePerNight": 4000,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-ganga-serenity-resort-4",
        "name": "Ganga Serenity Resort",
        "type": "Resort",
        "pricePerNight": 6500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-auto-local-bus-1",
        "mode": "Bus",
        "name": "Auto / Local Bus",
        "price": 500,
        "priceType": "perDay"
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1200,
        "priceType": "perDay"
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 2200,
        "priceType": "perDay"
      }
    ],
    "interests": [
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      }
    ],
    "places": [
      {
        "id": "place-laxman-jhula-area-1",
        "name": "Laxman Jhula Area",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Laxman Jhula Area.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-ganga-ghat-2",
        "name": "Ganga Ghat",
        "image": "",
        "interest": "Relaxation",
        "description": "Explore Ganga Ghat.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-neer-garh-waterfall-3",
        "name": "Neer Garh Waterfall",
        "image": "",
        "interest": "Nature",
        "description": "Explore Neer Garh Waterfall.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-beatles-ashram-4",
        "name": "Beatles Ashram",
        "image": "",
        "interest": "Culture",
        "description": "Explore Beatles Ashram.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      }
    ]
  }
};

const seedDestinationNames = {
  goa: "Goa",
  manali: "Manali",
  jaipur: "Jaipur",
  kerala: "Kerala",
  rishikesh: "Rishikesh",
};

for (const [slug, planner] of Object.entries(plannerDefaults)) {
  if (!seedDestinationNames[slug]) continue;
  let places = [...planner.places];
  for (const interest of planner.interests) {
    const ownPlaces = places.filter((place) => place.interest === interest.name);
    const missing = Math.max(0, 5 - ownPlaces.length);
    if (!missing) continue;
    const samplePlanner = {
      ...planner,
      slug,
      name: seedDestinationNames[slug],
      places: places.map((place) => place.interest === interest.name
        ? { ...place, interest: `${interest.name} (existing)` }
        : place),
      interests: [interest],
    };
    const existingNames = new Set(ownPlaces.map((place) => String(place.name || "").toLowerCase()));
    const additions = generateSamplePlaces(samplePlanner)
      .filter((place) => place.interest === interest.name && !existingNames.has(String(place.name || "").toLowerCase()))
      .slice(0, missing);
    const gap = Number(planner.schedule?.gapMinutes) || 0;
    additions.forEach((place) => {
      const duration = Number(place.durationHours) || 2;
      const startTime = ["07:00 AM", "09:30 AM", "12:00 PM", "03:00 PM", "05:30 PM", "08:00 PM"]
        .find((candidate) => {
          const start = parseMinutes(candidate);
          const end = start + duration * 60;
          return places.filter((other) => other.interest === interest.name).every((other) => {
            const otherStart = parseMinutes(other.startTime);
            if (otherStart === null) return true;
            const otherEnd = otherStart + (Number(other.durationHours) || 2) * 60;
            return start >= otherEnd + gap || end + gap <= otherStart;
          });
        });
      places.push({ ...place, startTime: startTime || place.startTime });
    });
  }
  for (const interest of planner.interests) {
    const sameInterest = places.filter((place) => place.interest === interest.name)
      .sort((first, second) => parseMinutes(first.startTime) - parseMinutes(second.startTime));
    if (sameInterest.length >= 3) {
      sameInterest[sameInterest.length - 1].startTime = "10:00 PM";
      sameInterest[sameInterest.length - 1].durationHours = 1.5;
    }
  }
  const eveningPlaceNames = new Set(["Kovalam Sunset Promenade", "Triveni Ghat Evening Aarti"]);
  places.forEach((place) => {
    if (eveningPlaceNames.has(place.name) && !place.bestTimeOfDay) place.bestTimeOfDay = "Evening";
  });
  planner.places = places;
}

plannerDefaults.goa = migratePlaces({ id: "goa", slug: "goa", name: "Goa", planner: plannerDefaults.goa }).planner;

export default plannerDefaults;
