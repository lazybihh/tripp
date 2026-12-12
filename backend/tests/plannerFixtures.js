// Deterministic inputs for the planner golden test: every destination, its boundary values,
// and a seeded random sample. Rebuilding the list must always produce the same cases.
import plannerDefaults, { withDefaults } from "../../src/services/plannerService.js";

const RULES = withDefaults({});
const DESTINATION_IDS = ["goa", "manali", "jaipur", "kerala", "rishikesh"];
const SEED = 20261207;
const SAMPLES_PER_DESTINATION = 50;

// mulberry32: a tiny seeded generator, so no dependency and the same cases on every machine.
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = mulberry32(SEED);
const pick = (list) => list[Math.floor(random() * list.length)];
const sample = (list, count) => {
  const copy = [...list];
  const out = [];
  while (out.length < count && copy.length) out.push(copy.splice(Math.floor(random() * copy.length), 1)[0]);
  return out;
};

const interestNames = (planner) =>
  (planner.interests || []).map((interest) => (typeof interest === "string" ? interest : interest.name)).filter(Boolean);

// The planner compares dates as local YYYY-MM-DD strings, so build them the same way.
function localDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function selectionFor(planner, overrides = {}) {
  const hotel = planner.hotels[0];
  const room = (hotel.rooms || [])[0];
  const transport = planner.transport[0];
  const transportClass = (transport.classes || [])[0];
  return {
    days: Math.max(1, Number(planner.minDays) || 1),
    travellers: 2,
    adults: 2,
    kids: 0,
    hotelId: hotel.id,
    roomId: room && room.id,
    transportId: transport.id,
    transportClassId: transportClass && transportClass.id,
    pickupCityId: transport.pickupId || "",
    pickupType: "none",
    interests: interestNames(planner).slice(0, 2),
    ...overrides,
  };
}

function tripFor(planner, overrides = {}) {
  const hotel = planner.hotels[0];
  return {
    days: 3,
    date: localDate(RULES.minDaysAhead + 20),
    budget: RULES.budgetTiers[2].label,
    stay: hotel.type,
    transport: "Any",
    interests: interestNames(planner).slice(0, 2),
    adults: 2,
    kids: 0,
    travellers: 2,
    pickup: { cityId: "", address: "", ownTransport: false },
    ...overrides,
  };
}

const kidAges = (count) => Array.from({ length: count }, (_, index) => 2 + index * 2);
const menuIds = (hotel) => {
  const menus = hotel.foodMenu || [];
  const categories = new Set();
  const ids = [];
  for (const item of menus) {
    if (!categories.has(item.category)) {
      categories.add(item.category);
      ids.push(item.id);
    }
  }
  return ids;
};

export function buildCases() {
  const cases = [];
  const add = (id, fn, ...args) => cases.push({ id, fn, args });

  // ---- rules, dates, budgets, parsing -------------------------------------------------
  for (const name of ["DEFAULT_PLANNER_RULES", "DEFAULT_TRANSPORT_BUFFERS", "MEAL_PLANS", "DEFAULT_MEAL_PRICES", "DEFAULT_MEALS_COVERED"]) {
    add(`rules:${name}`, name);
  }
  add("rules:withDefaults-empty", "withDefaults", {});
  add("rules:withDefaults-partial", "withDefaults", { minDaysAhead: 5, maxTravellers: 4, transportBuffers: { Flight: { toHotel: 15 } } });
  add("rules:mergeTransportBuffers-empty", "mergeTransportBuffers", {});
  add("rules:mergeTransportBuffers-partial", "mergeTransportBuffers", { Flight: { toHotel: 15 }, Train: { toStation: 5 } });
  add("rules:mergeTransportBuffers-zero", "mergeTransportBuffers", { Bus: { safety: 0 } });
  for (const mode of [...Object.keys(RULES.transportBuffers), "Unknown"]) {
    add(`rules:transportBuffersFor-${mode}`, "transportBuffersFor", mode, RULES);
  }
  for (const tier of RULES.budgetTiers) add(`rules:getBudgetCap-${tier.label}`, "getBudgetCap", tier.label, RULES);
  add("rules:getBudgetCap-unknown", "getBudgetCap", "no such tier", RULES);
  add("rules:getMinDate", "getMinDate", RULES);
  add("rules:getMaxDate", "getMaxDate", RULES);
  for (const value of ["", "0:00", "00:00", "9:00", "09:00", "9:00 AM", "12:00 AM", "12:00 PM", "11:59 PM", "23:59", "24:00", "25:00", "9:5", "abc", null]) {
    add(`rules:parseMinutes-${String(value)}`, "parseMinutes", value);
  }
  add("rules:scheduleTimeError-empty", "scheduleTimeError", {});
  add("rules:scheduleTimeError-valid", "scheduleTimeError", { dayStart: "09:00 AM", dayEnd: "09:00 PM" });
  add("rules:scheduleTimeError-legacy-day-times-ignored", "scheduleTimeError", {
    dayStart: "25:00", dayEnd: "08:00 AM",
    timing: { latestFirstActivity: "bad", eveningStartsAt: "bad", nightStartsAt: "bad", eveningEndsAt: "bad" },
  });
  for (const plan of ["Room only", "Breakfast", "Half board", "Full board"]) {
    for (const diet of ["veg", "nonveg"]) add(`rules:defaultMealPrice-${plan}-${diet}`, "defaultMealPrice", plan, diet, RULES);
  }

  // validatePlannerRules keeps two different contracts on purpose, so both results are recorded.
  add("rules:validate-default", "validatePlannerRules", RULES);
  add("rules:validate-empty", "validatePlannerRules", {});
  add("rules:validate-null", "validatePlannerRules", null);
  add("rules:validate-day-times-order", "validatePlannerRules", {
    ...RULES,
    dayTimes: { ...RULES.dayTimes, morningEndsAt: "09:00 AM" },
  });
  add("rules:validate-bad-tiers", "validatePlannerRules", { ...RULES, budgetTiers: [{ label: "bad", min: 10, max: 5 }] });
  add("rules:validate-last-tier-max", "validatePlannerRules", { ...RULES, budgetTiers: RULES.budgetTiers.map((tier) => ({ ...tier, max: tier.max ?? 999999 })) });
  add("rules:validate-max-travellers-0", "validatePlannerRules", { ...RULES, maxTravellers: 0 });
  add("rules:validate-min-over-max", "validatePlannerRules", { ...RULES, minDaysAhead: 30, maxAdvanceDays: 10 });
  add("rules:validate-buffer-999", "validatePlannerRules", { ...RULES, transportBuffers: { Flight: { toHotel: 999, toStation: 90, safety: 90 } } });
  add("rules:validate-pickup-days-negative", "validatePlannerRules", { ...RULES, pickupEditDaysBefore: -1 });
  add("rules:validate-travel-max-adults", "validatePlannerRules", { ...RULES, travelTypes: RULES.travelTypes.map((type) => ({ ...type, maxAdults: 500 })) });

  const now = new Date("2026-12-07T12:00:00");
  const booking = (offsetDays, overrides = {}) => ({
    pickupType: "door",
    pickupCityId: RULES.pickupCities[0].id,
    date: localDate(offsetDays),
    createdAt: localDate(-1),
    ...overrides,
  });
  add("rules:canEditPickup-today", "canEditPickup", booking(0), RULES, now);
  add("rules:canEditPickup-limit", "canEditPickup", booking(RULES.pickupEditDaysBefore), RULES, now);
  add("rules:canEditPickup-past-limit", "canEditPickup", booking(RULES.pickupEditDaysBefore + 1), RULES, now);
  add("rules:canEditPickup-none", "canEditPickup", booking(1, { pickupType: "none" }), RULES, now);
  add("rules:canEditPickup-null", "canEditPickup", null, RULES, now);

  // ---- per destination ----------------------------------------------------------------
  for (const id of DESTINATION_IDS) {
    const planner = plannerDefaults[id];
    const destination = { id, slug: id, name: id, planner };
    const hotels = planner.hotels;
    const lastHotel = hotels[hotels.length - 1];
    const lastRooms = lastHotel.rooms || [];
    const lastRoom = lastRooms[lastRooms.length - 1];
    const transport = planner.transport[0];
    const names = interestNames(planner);

    add(`${id}:isPlannable`, "isPlannable", destination);
    add(`${id}:isPlannable-disabled`, "isPlannable", { planner: { ...planner, enabled: false } });
    add(`${id}:isPlannable-empty`, "isPlannable", {});
    add(`${id}:transportForPickup`, "transportForPickup", planner.transport, transport.pickupId || "", false);
    add(`${id}:transportForPickup-own`, "transportForPickup", planner.transport, transport.pickupId || "", true);
    add(`${id}:transportForPickup-unknown`, "transportForPickup", planner.transport, "no-such-city", false);

    const base = selectionFor(planner);
    add(`${id}:getPartyUnits`, "getPartyUnits", base, RULES);
    add(`${id}:getPartyUnits-max`, "getPartyUnits", { ...base, travellers: RULES.maxTravellers, adults: RULES.maxTravellers }, RULES);
    add(`${id}:getPartyUnits-many-kids`, "getPartyUnits", { ...base, travellers: 2 + RULES.maxKids, adults: 2, kids: RULES.maxKids, kidAges: kidAges(RULES.maxKids) }, RULES);

    add(`${id}:normalizeTripParty`, "normalizeTripParty", tripFor(planner), RULES);
    add(`${id}:normalizeTripParty-empty`, "normalizeTripParty", {}, RULES);
    add(`${id}:normalizeTripParty-max`, "normalizeTripParty", tripFor(planner, { travellers: RULES.maxTravellers, adults: RULES.maxTravellers, kids: 0, kidAges: [] }), RULES);
    add(`${id}:normalizeTripParty-many-kids`, "normalizeTripParty", tripFor(planner, { travellers: 2 + RULES.maxKids, adults: 2, kids: RULES.maxKids, kidAges: kidAges(RULES.maxKids) }), RULES);

    add(`${id}:cost-min-days`, "getTripCostBreakdown", destination, { ...base, days: planner.minDays }, RULES);
    add(`${id}:cost-max-days`, "getTripCostBreakdown", destination, { ...base, days: planner.maxDays }, RULES);
    add(`${id}:cost-single`, "getTripCostBreakdown", destination, { ...base, travellers: 1, adults: 1 }, RULES);
    add(`${id}:cost-max-party`, "getTripCostBreakdown", destination, { ...base, travellers: RULES.maxTravellers, adults: RULES.maxTravellers }, RULES);
    add(`${id}:cost-many-kids`, "getTripCostBreakdown", destination, { ...base, travellers: 2 + RULES.maxKids, adults: 2, kids: RULES.maxKids, kidAges: kidAges(RULES.maxKids) }, RULES);
    add(`${id}:cost-other-hotel`, "getTripCostBreakdown", destination, { ...base, hotelId: lastHotel.id, roomId: lastRoom && lastRoom.id }, RULES);
    add(`${id}:cost-no-hotel`, "getTripCostBreakdown", destination, { days: 3, travellers: 2 }, RULES);
    add(`${id}:estimate`, "estimateTripCost", destination, base, RULES);

    add(`${id}:checkTrip-valid`, "checkTrip", destination, tripFor(planner), RULES);
    add(`${id}:checkTrip-zero-days`, "checkTrip", destination, tripFor(planner, { days: 0 }), RULES);
    add(`${id}:checkTrip-366-days`, "checkTrip", destination, tripFor(planner, { days: 366 }), RULES);
    add(`${id}:checkTrip-zero-adults`, "checkTrip", destination, tripFor(planner, { travellers: 0, adults: 0 }), RULES);
    add(`${id}:checkTrip-door-pickup`, "checkTrip", destination, tripFor(planner, { pickup: { cityId: RULES.pickupCities[0].id, address: "Hotel", ownTransport: false } }), RULES);
    add(`${id}:checkTrip-own-transport`, "checkTrip", destination, tripFor(planner, { pickup: { cityId: "", address: "", ownTransport: true } }), RULES);
    add(`${id}:checkTrip-require-address`, "checkTrip", destination, tripFor(planner), RULES, { requirePickupAddress: true });

    hotels.forEach((hotel, index) => {
      add(`${id}:hotel-${index}:mealPlan`, "mealPlanOf", hotel);
      add(`${id}:hotel-${index}:mealsCovered`, "mealsCoveredOf", hotel);
      add(`${id}:hotel-${index}:mealMenu`, "hotelMealMenu", hotel, RULES);
      add(`${id}:hotel-${index}:mealPrices`, "resolveMealPrices", hotel, RULES);
      add(`${id}:hotel-${index}:legacyFood`, "legacyFoodItemsForPlan", hotel);
      add(`${id}:hotel-${index}:diet`, "dietForFoodSelections", hotel, menuIds(hotel));
    });

    for (let index = 0; index < SAMPLES_PER_DESTINATION; index += 1) {
      const hotel = pick(hotels);
      const rooms = hotel.rooms || [];
      const room = rooms.length ? pick(rooms) : undefined;
      const ride = pick(planner.transport);
      const rideClasses = ride.classes || [];
      const rideClass = rideClasses.length ? pick(rideClasses) : undefined;
      const days = planner.minDays + Math.floor(random() * (planner.maxDays - planner.minDays + 1));
      const adults = 1 + Math.floor(random() * RULES.maxTravellers);
      const kids = Math.floor(random() * (RULES.maxKids + 1));
      const trip = tripFor(planner, {
        days,
        travellers: adults + kids,
        adults,
        kids,
        kidAges: kidAges(kids),
        budget: pick(RULES.budgetTiers).label,
        stay: hotel.type,
        transport: ride.mode,
        interests: sample(names, Math.min(names.length, 1 + Math.floor(random() * 3))),
        pickup: { cityId: pick(RULES.pickupCities).id, address: random() > 0.5 ? "Hotel" : "", ownTransport: false },
      });
      const choice = {
        ...base,
        days,
        travellers: adults + kids,
        adults,
        kids,
        kidAges: kidAges(kids),
        hotelId: hotel.id,
        roomId: room && room.id,
        transportId: ride.id,
        transportClassId: rideClass && rideClass.id,
        pickupCityId: pick(RULES.pickupCities).id,
      };
      add(`${id}:random-${index}:cost`, "getTripCostBreakdown", destination, choice, RULES);
      add(`${id}:random-${index}:check`, "checkTrip", destination, trip, RULES);
      add(`${id}:random-${index}:party`, "normalizeTripParty", trip, RULES);
    }
  }

  return cases;
}
