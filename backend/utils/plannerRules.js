// plannerRules.js - the planner's default rules, trip price/rule checks, and planner-rule validation.
// Everything here lives in the backend (it does not read any frontend file).
// The frontend keeps its own planner code in frontend/src/services/plannerService.js; `npm test`
// checks that the two give the same answers, so change both together.
import { HttpError } from "../middleware/errors.js";
import Settings from "../models/Settings.js";
import { optionalNumber, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { DEFAULT_PLANNER_RULES } from "../../shared/planner/defaultPlannerRules.js";

// The built-in rules live in shared/planner/defaultPlannerRules.js and are used here whenever
// no rules were saved yet. Re-exported so existing imports keep working.
export { DEFAULT_PLANNER_RULES };

const PROPERTY_TYPES = ["Hotel", "Hostel", "Resort", "Villa"];
const TRANSPORT_MODES = ["Flight", "Train", "Bus", "Car", "Bike", "Local"];

// Meal plans keep their saved values; each plan has a veg and a non-veg price per person per day.
export const MEAL_PLANS = ["Room only", "Breakfast", "Half board", "Full board"];
export const DEFAULT_MEALS_COVERED = {
  "Room only": "",
  Breakfast: "Breakfast",
  "Half board": "Breakfast and dinner",
  "Full board": "Breakfast, lunch and dinner",
};
export const DEFAULT_MEAL_PRICES = {
  Breakfast: { veg: 150, nonVeg: 250 },
  "Half board": { veg: 450, nonVeg: 650 },
  "Full board": { veg: 750, nonVeg: 1000 },
};
const MAX_CUSTOM_TRIP_DAYS = 365;
const MAX_CUSTOM_TRAVELLERS = 100;

const finite = (value) => typeof value === "number" && Number.isFinite(value);

// ---------- rules ----------

// Transfer and safety minutes per transport mode, with each missing value taken from the defaults.
// Keep equal to DEFAULT_TRANSPORT_BUFFERS in the frontend.
export const DEFAULT_TRANSPORT_BUFFERS = DEFAULT_PLANNER_RULES.transportBuffers;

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

// Fills every missing rule with its default.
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
      ...DEFAULT_PLANNER_RULES.plannerMessages,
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

const plannerFor = (destination) => destination?.planner || {};

const tierFor = (label, rules) => withDefaults(rules).budgetTiers.find((tier) => tier.label === label);

const capValue = (tier) => tier?.max == null ? Infinity : Number(tier.max);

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

// ---------- stays and transport ----------

const parseStayStars = (stay) => {
  const match = /^([1-5])\s*star$/i.exec(String(stay || "").trim());
  return match ? Number(match[1]) : null;
};

// Stars of a hotel. Older saved hotels have no `stars`, so it comes from the rating.
function hotelStars(hotel) {
  const stars = Number(hotel?.stars);
  if (Number.isInteger(stars) && stars >= 1 && stars <= 5) return stars;
  const rating = Number(hotel?.rating);
  if (Number.isFinite(rating) && rating > 0) return Math.min(5, Math.max(1, Math.round(rating)));
  return 3;
}

// Does the hotel belong to the chosen stay ("3 Star", or an old type such as "Resort")?
function hotelMatchesStay(hotel, stay) {
  const wanted = parseStayStars(stay);
  if (wanted !== null) return hotelStars(hotel) === wanted;
  return hotel?.type === stay;
}

// One row per bookable choice: every ticket class of a transport item,
// or the item itself when it has no classes (older data).
function transportOptions(item) {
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

const transportOptionKey = (option) => `${option.itemId}::${option.classId || ""}`;

export function transportForPickup(transports = [], pickupCityId = "", ownTransport = false) {
  const list = (Array.isArray(transports) ? transports : []).filter((item) => item && item.active !== false);
  if (ownTransport) return list.filter((item) => !item.pickupId);
  if (!pickupCityId) return list;
  return list.filter((item) => !item.pickupId || item.pickupId === pickupCityId);
}

// ---------- who is travelling ----------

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

// ---------- trip price and trip check ----------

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

function foodCostPerPerson(hotel, selection, rules, days) {
  const menu = hotelMealMenu(hotel, rules);
  if (!menu.length) return 0;
  const selected = effectiveFoodSelections(menu, selection?.foodSelections);
  return menu.reduce((total, item) => total + (selected.has(item.id) ? Math.max(0, optionalNumber(item.pricePerPersonPerDay) ?? 0) : 0), 0) * days;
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

export function dietForFoodSelections(hotel, foodSelections = []) {
  const menu = hotelMealMenu(hotel);
  return menu.find((item) => item.diet === "nonveg" && foodSelections.includes(item.id))
    ? "nonveg"
    : "veg";
}

// One diet per hotel: an invalid or missing selection falls back to Veg.
function effectiveFoodSelections(menu, selectedIds) {
  const ids = Array.isArray(selectedIds) ? selectedIds : [];
  const valid = ids.filter((id) => menu.some((item) => item.id === id));
  if (valid.length) return new Set(valid);
  const fallback = menu.find((item) => item.diet === "veg") || menu[0];
  return new Set(fallback ? [fallback.id] : []);
}

function activityCostPerPerson(destination, selection) {
  const places = Array.isArray(plannerFor(destination).places) ? plannerFor(destination).places : [];
  const keys = resolvePlaceActivityKeys(destination, Array.isArray(selection.activities) ? selection.activities : []);
  const costs = new Map(places.flatMap((place) => (place.activities || []).map((activity) =>
    [`${place.id}:${activity.id}`, Number(activity.costPerPerson) || 0]
  )));
  return keys.reduce((total, key) => total + (costs.get(key) || 0), 0);
}

// Strict: a missing `days` uses the destination's minimum (or 2); an unreadable one gives no estimate.
export function getTripCostBreakdown(destination, selection = {}, rules = DEFAULT_PLANNER_RULES) {
  const planner = plannerFor(destination);
  const days = Number(selection.days ?? planner.minDays ?? 2);
  if (!Number.isFinite(days)) return null;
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
  const activityRate = activityCostPerPerson(destination, selection);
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

export function estimateTripCost(destination, selection = {}, rules = DEFAULT_PLANNER_RULES) {
  return getTripCostBreakdown(destination, selection, rules)?.total ?? Infinity;
}

// Strict: a maxDays that is not a number never lets a trip through.
export function checkTrip(destination, trip, rules = DEFAULT_PLANNER_RULES, { requirePickupAddress = false } = {}) {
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
    if (!Array.isArray(trip.activities) || trip.activities.length > 100 || new Set(trip.activities).size !== trip.activities.length) {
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
    const menu = hotelMealMenu(hotel, withDefaults(rules));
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
  if (estimateTripCost(destination, { ...trip, ...party, days }, settings) > capValue(budget)) {
    return { ok: false, message: settings.plannerMessages.overBudget };
  }
  return { ok: true };
}

// ---------- times ----------

// "09:00 AM", "9:30 pm" or "14:00" -> minutes after midnight, or null (same as the frontend).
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

// The optional time fields of a slot. Older saved slots have none of them.
function slotTimesAreValid(slot) {
  const time = (value) => value === undefined || (typeof value === "string" && parseMinutes(value) !== null);
  return (slot.startMinutes === undefined ||
      (Number.isInteger(slot.startMinutes) && slot.startMinutes >= 0 && slot.startMinutes < 1440)) &&
    (slot.day1Mode === undefined || ["activities", "checkInOnly"].includes(slot.day1Mode)) &&
    time(slot.day1Start) && time(slot.arrivesAt);
}

// Defaults of the destination schedule times; keep equal to DEFAULT_SCHEDULE in the frontend.
const DEFAULT_DAY = { dayStart: "10:00 AM", dayEnd: "06:00 PM" };
export const DEFAULT_TIMING = {
  allowBeforeCheckIn: true,
  latestFirstActivity: "08:00 PM",
  restMinutes: 45,
  extraTransferMinutes: 0,
  checkOutMinutes: 30,
  hotelCheckOutTime: "",
  eveningStartsAt: "05:00 PM",
  nightStartsAt: "09:00 PM",
  eveningEndsAt: "11:00 PM",
};
const DEFAULT_MEALS = {
  breakfast: { title: "Breakfast", start: "08:00 AM", minutes: 45, text: "At your hotel" },
  lunch: { title: "Lunch", start: "01:00 PM", minutes: 60, text: "Local lunch break" },
  dinner: { title: "Dinner", start: "08:00 PM", minutes: 60, text: "Dinner at your hotel" },
};

// Why the day window, meals or check-in time cannot be saved ("" when they can).
export function scheduleTimeError(schedule = {}) {
  const time = (value) => (typeof value === "string" ? parseMinutes(value) : null);
  const dayStart = time(schedule.dayStart ?? DEFAULT_DAY.dayStart);
  const dayEnd = time(schedule.dayEnd ?? DEFAULT_DAY.dayEnd);
  if (dayStart === null || dayEnd === null || dayStart >= dayEnd) return "The day must start before it ends.";
  const leave = schedule.departure?.leaveByMinutes;
  if (leave !== undefined && !(Number.isInteger(leave) && leave >= 0 && leave < 1440)) return "Choose a valid leave-by time.";
  const checkIn = schedule.arrival?.checkInTime;
  if (checkIn && time(checkIn) === null) return "Choose a valid hotel check-in time.";
  const timing = { ...DEFAULT_TIMING, ...(schedule.timing || {}) };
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
  if (schedule.meals !== undefined && schedule.meals?.enabled !== undefined && typeof schedule.meals.enabled !== "boolean") {
    return "Meals enabled must be true or false.";
  }
  const meals = [];
  for (const key of Object.keys(DEFAULT_MEALS)) {
    const meal = { ...DEFAULT_MEALS[key], ...(schedule.meals?.[key] || {}) };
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

// ---------- validating the rules an admin saves ----------

export function validatePlannerRules(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "Trip planner rules must be an object.");
  }
  const rules = withDefaults(input);
  const nonNegative = ["foodPerPersonPerDay", "minDaysAhead", "maxAdvanceDays", "maxTravellers"];
  for (const field of nonNegative) {
    if (!finite(rules[field]) || Number(rules[field]) < 0) {
      throw new HttpError(400, `${field} must be a number greater than or equal to zero.`);
    }
  }
  if (!Number.isInteger(Number(rules.maxAdvanceDays)) || Number(rules.maxAdvanceDays) < 1 || Number(rules.maxAdvanceDays) > 730) {
    throw new HttpError(400, "maxAdvanceDays must be a whole number from 1 to 730.");
  }
  if (!Number.isInteger(Number(rules.minDaysAhead)) || Number(rules.minDaysAhead) < 0 || Number(rules.minDaysAhead) > 730) {
    throw new HttpError(400, "minDaysAhead must be a whole number from 0 to 730.");
  }
  if (Number(rules.minDaysAhead) > Number(rules.maxAdvanceDays)) {
    throw new HttpError(400, "minDaysAhead cannot be greater than maxAdvanceDays.");
  }
  if (!Number.isInteger(Number(rules.maxTravellers)) || Number(rules.maxTravellers) < 1) {
    throw new HttpError(400, "maxTravellers must be a whole number of at least 1.");
  }
  if (!Number.isInteger(rules.maxKids) || rules.maxKids < 0 || rules.maxKids > 100) {
    throw new HttpError(400, "Maximum kids must be a whole number from 0 to 100.");
  }
  if (!Array.isArray(rules.timeSlots) || !rules.timeSlots.length || rules.timeSlots.length > 24) {
    throw new HttpError(400, "Add at least one time-of-day slot.");
  }
  const timeSlotIds = new Set();
  const timeSlotLabels = new Set();
  let enabledTimeSlots = 0;
  for (const slot of rules.timeSlots) {
    const label = typeof slot?.label === "string" ? slot.label.trim() : "";
    if (!label || typeof slot.id !== "string" || !slot.id.trim() ||
      !Number.isInteger(slot.startHour) || slot.startHour < 0 || slot.startHour > 23 ||
      typeof slot.enabled !== "boolean") {
      throw new HttpError(400, "Each time slot needs an ID, label, start hour from 0 to 23, and enabled state.");
    }
    if (!slotTimesAreValid(slot)) {
      throw new HttpError(400, `Choose a valid Day 1 setting, Day 1 start and arrival time for "${label}".`);
    }
    if (timeSlotIds.has(slot.id) || timeSlotLabels.has(label.toLowerCase())) {
      throw new HttpError(400, "Time slot IDs and labels must be unique.");
    }
    timeSlotIds.add(slot.id);
    timeSlotLabels.add(label.toLowerCase());
    if (slot.enabled) enabledTimeSlots += 1;
  }
  if (!enabledTimeSlots) throw new HttpError(400, "At least one time-of-day slot must stay enabled.");

  // Minutes around a real ticket, per transport mode (0 to 240 each).
  for (const [mode, row] of Object.entries(mergeTransportBuffers(rules.transportBuffers))) {
    for (const key of ["toHotel", "toStation", "safety"]) {
      if (!Number.isInteger(row[key]) || row[key] < 0 || row[key] > 240) {
        throw new HttpError(400, `${mode} ${key === "toHotel" ? "transfer to the hotel" : key === "toStation" ? "transfer to the station" : "safety margin"} must be a whole number from 0 to 240.`);
      }
    }
  }

  if (!Array.isArray(rules.travelTypes) || !rules.travelTypes.length || rules.travelTypes.length > 20) {
    throw new HttpError(400, "Add at least one travel type.");
  }
  const travelTypeNames = new Set();
  for (const type of rules.travelTypes) {
    const name = typeof type?.name === "string" ? type.name.trim() : "";
    if (!name || typeof type.allowsKids !== "boolean" ||
      !Number.isInteger(type.minAdults) || type.minAdults < 1 ||
      !Number.isInteger(type.maxAdults) || type.maxAdults < type.minAdults || type.maxAdults > 100) {
      throw new HttpError(400, "Each travel type needs a name, kids setting, and valid adult limits.");
    }
    if (travelTypeNames.has(name.toLowerCase())) {
      throw new HttpError(400, "Travel type names must be unique.");
    }
    travelTypeNames.add(name.toLowerCase());
  }

  if (!Array.isArray(rules.kidAgeBands) || !rules.kidAgeBands.length || rules.kidAgeBands.length > 50) {
    throw new HttpError(400, "Keep at least one kid age band.");
  }
  const ageBandLabels = new Set();
  const sortedAgeBands = [...rules.kidAgeBands].sort((a, b) => a.minAge - b.minAge);
  let previousAge = -1;
  for (const band of sortedAgeBands) {
    const label = typeof band?.label === "string" ? band.label.trim() : "";
    if (!label || !Number.isInteger(band.minAge) || band.minAge < 0 ||
      !Number.isInteger(band.maxAge) || band.maxAge < band.minAge || band.maxAge > 120 ||
      !finite(band.factor) || band.factor < 0 || band.factor > 2) {
      throw new HttpError(400, "Each kid age band needs a label, valid age range, and factor from 0 to 2.");
    }
    if (ageBandLabels.has(label.toLowerCase())) {
      throw new HttpError(400, "Kid age band labels must be unique.");
    }
    if (band.minAge <= previousAge) throw new HttpError(400, "Kid age ranges must not overlap.");
    ageBandLabels.add(label.toLowerCase());
    previousAge = band.maxAge;
  }
  for (const field of ["kidsType", "typeSwitch", "overBudget"]) {
    if (typeof rules.plannerMessages?.[field] !== "string" || !rules.plannerMessages[field].trim()) {
      throw new HttpError(400, "Planner visitor messages cannot be empty.");
    }
  }
  if (!Array.isArray(rules.budgetTiers) || !rules.budgetTiers.length || rules.budgetTiers.length > 50) {
    throw new HttpError(400, "budgetTiers must contain between 1 and 50 ranges.");
  }

  let previousMax = -Infinity;
  const labels = new Set();
  rules.budgetTiers.forEach((tier, index) => {
    if (!tier || typeof tier.label !== "string" || !tier.label.trim() ||
      !finite(tier.min) || Number(tier.min) < 0 ||
      (tier.max !== null && (!finite(tier.max) || Number(tier.max) < 0))) {
      throw new HttpError(400, "Each budget tier needs a label and valid minimum and maximum values.");
    }
    if (labels.has(tier.label.trim())) throw new HttpError(400, "Budget tier labels must be unique.");
    labels.add(tier.label.trim());
    const min = Number(tier.min);
    const max = tier.max === null ? Infinity : Number(tier.max);
    if (min >= max || min < previousMax || (tier.max === null && index !== rules.budgetTiers.length - 1)) {
      throw new HttpError(400, "Budget tiers must be sorted, non-overlapping ranges with minimum less than maximum.");
    }
    previousMax = max;
  });
  if (rules.budgetTiers[rules.budgetTiers.length - 1].max !== null) {
    throw new HttpError(400, "The final budget tier must have no maximum.");
  }
  if (!Number.isInteger(Number(rules.pickupEditDaysBefore)) || Number(rules.pickupEditDaysBefore) < 0 || Number(rules.pickupEditDaysBefore) > 365) {
    throw new HttpError(400, "pickupEditDaysBefore must be a whole number from 0 to 365.");
  }
  if (!Array.isArray(rules.pickupCities) || rules.pickupCities.length > 100) {
    throw new HttpError(400, "pickupCities must be a list of up to 100 cities.");
  }
  const cityIds = new Set();
  const cityNames = new Set();
  for (const city of rules.pickupCities) {
    const id = typeof city?.id === "string" ? city.id.trim() : "";
    const name = typeof city?.name === "string" ? city.name.trim() : "";
    if (!id || !name) throw new HttpError(400, "Each pickup city needs an ID and a name.");
    if (cityIds.has(id.toLowerCase()) || cityNames.has(name.toLowerCase())) {
      throw new HttpError(400, "Pickup city IDs and names must be unique.");
    }
    cityIds.add(id.toLowerCase());
    cityNames.add(name.toLowerCase());
  }
  return rules;
}

// The planner rules saved in Admin > Settings (or the built-in rules if nothing was saved yet).
export async function loadPlannerRules() {
  const settings = await Settings.findOne();
  return settings?.plannerRules || DEFAULT_PLANNER_RULES;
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
