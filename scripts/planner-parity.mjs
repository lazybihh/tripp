// Runs the planner functions that exist in BOTH backend/utils/plannerRules.js and
// src/services/plannerService.js on the same inputs and reports every difference.
// Read-only: it imports both modules and touches no data.
// Run: node scripts/planner-parity.mjs
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (relative) => import(pathToFileURL(path.join(root, relative)).href);
const backend = await load("backend/utils/plannerRules.js");
const frontend = await load("src/services/plannerService.js");

// A real planner document (the frontend ships the same defaults the backend seeds).
const planner = frontend.default.goa;
const destination = { id: "goa", slug: "goa", name: "Goa", planner };
const rules = frontend.withDefaults({});
const hotel = planner.hotels[0];
const room = hotel.rooms[0];
const secondHotel = planner.hotels[1];
const transport = planner.transport[0];
const transportClass = transport.classes[0];
const foodItem = hotel.foodMenu[0];

const selection = {
  days: 3,
  travellers: 2,
  adults: 2,
  kids: 0,
  hotelId: hotel.id,
  roomId: room.id,
  transportId: transport.id,
  transportClassId: transportClass.id,
  pickupCityId: transport.pickupId || "pune",
  pickupType: "none",
  interests: planner.interests.slice(0, 2),
};
const kidSelection = { ...selection, travellers: 3, adults: 2, kids: 1, kidAges: [6] };
const foodSelection = { ...selection, foodSelections: [foodItem.id] };

const trip = {
  days: 3,
  travellers: 2,
  adults: 2,
  kids: 0,
  hotelId: hotel.id,
  roomId: room.id,
  transportId: transport.id,
  transportClassId: transportClass.id,
  pickupCityId: transport.pickupId || "pune",
  pickupType: "none",
  date: "2027-02-10",
  interests: planner.interests.slice(0, 2),
};

const CASES = [
  // constants
  ["DEFAULT_PLANNER_RULES", (m) => m.DEFAULT_PLANNER_RULES],
  ["DEFAULT_TRANSPORT_BUFFERS", (m) => m.DEFAULT_TRANSPORT_BUFFERS],
  ["MEAL_PLANS", (m) => m.MEAL_PLANS],
  ["DEFAULT_MEAL_PRICES", (m) => m.DEFAULT_MEAL_PRICES],
  ["DEFAULT_MEALS_COVERED", (m) => m.DEFAULT_MEALS_COVERED],

  // rules plumbing
  ["withDefaults({})", (m) => m.withDefaults({})],
  ["withDefaults(partial)", (m) => m.withDefaults({ minDaysAhead: 5, maxTravellers: 4, transportBuffers: { Flight: { toHotel: 15 } } })],
  ["mergeTransportBuffers(saved)", (m) => m.mergeTransportBuffers({ Flight: { toHotel: 15 }, Train: { toStation: 5 } })],
  ["transportBuffersFor('Flight', rules)", (m) => m.transportBuffersFor("Flight", rules)],
  ["transportBuffersFor('Bike', rules)", (m) => m.transportBuffersFor("Bike", rules)],
  ["getBudgetCap(₹10,000 – ₹25,000)", (m) => m.getBudgetCap("₹10,000 – ₹25,000", rules)],
  ["getBudgetCap(₹2,00,000+)", (m) => m.getBudgetCap("₹2,00,000+", rules)],
  ["getBudgetCap(unknown)", (m) => m.getBudgetCap("nope", rules)],
  ["getMinDate(rules)", (m) => m.getMinDate(rules) instanceof Date ? "date" : m.getMinDate(rules)],
  ["getMaxDate(rules)", (m) => m.getMaxDate(rules) instanceof Date ? "date" : m.getMaxDate(rules)],

  // destination + triage
  ["isPlannable(enabled)", (m) => m.isPlannable(destination)],
  ["isPlannable(disabled)", (m) => m.isPlannable({ planner: { enabled: false } })],
  ["isPlannable(no planner)", (m) => m.isPlannable({})],
  ["transportForPickup(pune)", (m) => m.transportForPickup(planner.transport, "pune", false)],
  ["transportForPickup(own car)", (m) => m.transportForPickup(planner.transport, "pune", true)],
  ["getPartyUnits(selection)", (m) => m.getPartyUnits(selection, rules)],
  ["getPartyUnits(kids)", (m) => m.getPartyUnits(kidSelection, rules)],
  ["normalizeTripParty(trip)", (m) => m.normalizeTripParty(trip, rules)],
  ["normalizeTripParty(kids)", (m) => m.normalizeTripParty(kidSelection, rules)],
  ["normalizeTripParty({})", (m) => m.normalizeTripParty({}, rules)],

  // hotel meals
  ["mealPlanOf(hotel)", (m) => m.mealPlanOf(hotel)],
  ["mealsCoveredOf(hotel)", (m) => m.mealsCoveredOf(hotel)],
  ["legacyFoodItemsForPlan(hotel)", (m) => m.legacyFoodItemsForPlan(hotel)],
  ["defaultMealPrice(Breakfast, veg)", (m) => m.defaultMealPrice("Breakfast", "veg", rules)],
  ["defaultMealPrice(Half board, nonveg)", (m) => m.defaultMealPrice("Half board", "nonveg", rules)],
  ["resolveMealPrices(hotel)", (m) => m.resolveMealPrices(hotel, rules)],
  ["hotelMealMenu(hotel)", (m) => m.hotelMealMenu(hotel, rules)],
  ["dietForFoodSelections(hotel, [breakfast])", (m) => m.dietForFoodSelections(hotel, [foodItem.id])],
  ["dietForFoodSelections(hotel, [])", (m) => m.dietForFoodSelections(hotel, [])],

  // pricing
  ["getTripCostBreakdown(base)", (m) => m.getTripCostBreakdown(destination, selection, rules)],
  ["getTripCostBreakdown(kids)", (m) => m.getTripCostBreakdown(destination, kidSelection, rules)],
  ["getTripCostBreakdown(food)", (m) => m.getTripCostBreakdown(destination, foodSelection, rules)],
  ["getTripCostBreakdown(other hotel)", (m) => m.getTripCostBreakdown(destination, { ...selection, hotelId: secondHotel.id, roomId: secondHotel.rooms[0].id }, rules)],
  ["getTripCostBreakdown(no hotel)", (m) => m.getTripCostBreakdown(destination, { days: 3, travellers: 2 }, rules)],
  ["estimateTripCost(base)", (m) => m.estimateTripCost(destination, selection, rules)],

  // validation
  ["checkTrip(full trip)", (m) => m.checkTrip(destination, trip, rules)],
  ["checkTrip({})", (m) => m.checkTrip(destination, {}, rules)],
  ["checkTrip(too many days)", (m) => m.checkTrip(destination, { ...trip, days: 99 }, rules)],
  ["checkTrip(kids)", (m) => m.checkTrip(destination, { ...kidSelection, date: trip.date }, rules)],
  ["checkTrip(requirePickupAddress)", (m) => m.checkTrip(destination, trip, rules, { requirePickupAddress: true })],
  ["parseMinutes('09:00 AM')", (m) => m.parseMinutes("09:00 AM")],
  ["parseMinutes('9:30 PM')", (m) => m.parseMinutes("9:30 PM")],
  ["parseMinutes('14:30')", (m) => m.parseMinutes("14:30")],
  ["parseMinutes('25:00')", (m) => m.parseMinutes("25:00")],
  ["parseMinutes('')", (m) => m.parseMinutes("")],
  ["parseMinutes(null)", (m) => m.parseMinutes(null)],
  ["scheduleTimeError({})", (m) => m.scheduleTimeError({})],
  ["scheduleTimeError(bad)", (m) => m.scheduleTimeError({ dayStart: "abc", dayEnd: "09:00" })],
  ["validatePlannerRules(default rules)", (m) => m.validatePlannerRules(rules)],
  ["validatePlannerRules({})", (m) => m.validatePlannerRules({})],
  ["validatePlannerRules(null)", (m) => m.validatePlannerRules(null)],
  ["validatePlannerRules(empty slots)", (m) => m.validatePlannerRules({ ...rules, timeSlots: [] })],
  ["validatePlannerRules(bad budget tiers)", (m) => m.validatePlannerRules({ ...rules, budgetTiers: [{ label: "x", min: 10, max: 5 }] })],
  ["validatePlannerRules(last tier has max)", (m) => m.validatePlannerRules({ ...rules, budgetTiers: rules.budgetTiers.map((tier) => ({ ...tier, max: tier.max ?? 999999 })) })],
  ["validatePlannerRules(maxTravellers 0)", (m) => m.validatePlannerRules({ ...rules, maxTravellers: 0 })],
  ["validatePlannerRules(minDaysAhead > maxAdvanceDays)", (m) => m.validatePlannerRules({ ...rules, minDaysAhead: 30, maxAdvanceDays: 10 })],
  ["validatePlannerRules(transport buffer 999)", (m) => m.validatePlannerRules({ ...rules, transportBuffers: { Flight: { toHotel: 999, toStation: 90, safety: 90 } } })],
  ["validatePlannerRules(pickupEditDaysBefore -1)", (m) => m.validatePlannerRules({ ...rules, pickupEditDaysBefore: -1 })],
  ["validatePlannerRules(travel type maxAdults 500)", (m) => m.validatePlannerRules({ ...rules, travelTypes: rules.travelTypes.map((type) => ({ ...type, maxAdults: 500 })) })],
  ["canEditPickup(booking yes)", (m) => m.canEditPickup({ pickupType: "door", pickupCityId: "pune", date: new Date(Date.now() + 86400000 * 3).toISOString(), createdAt: new Date().toISOString() }, rules, new Date())],
  ["canEditPickup(no pickup)", (m) => m.canEditPickup({ pickupType: "none" }, rules, new Date())],
  ["canEditPickup(no booking)", (m) => m.canEditPickup(null, rules, new Date())],
];

const clean = (value) => JSON.parse(JSON.stringify(value, (key, item) => {
  if (typeof item === "number" && !Number.isFinite(item)) return String(item);
  return item;
}));
const run = (api, fn) => {
  try {
    return { ok: true, value: clean(fn(api)) };
  } catch (error) {
    return { ok: false, error: { name: error.name, status: error.status, message: String(error.message).split("\n")[0] } };
  }
};
const show = (result) => result.ok ? JSON.stringify(result.value) : `THREW ${result.error.name}${result.error.status ? " " + result.error.status : ""}: ${result.error.message}`;
const shorten = (text) => text.length > 220 ? text.slice(0, 220) + "…" : text;

// Order-insensitive deep comparison, so a difference in key order is reported as exactly that.
const sortKeys = (value) => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) sorted[key] = sortKeys(value[key]);
    return sorted;
  }
  return value;
};
const canonical = (value) => JSON.stringify(sortKeys(value));
const diffPaths = (a, b, prefix = "", out = []) => {
  if (a === b) return out;
  const bothObjects = a && b && typeof a === "object" && typeof b === "object";
  if (!bothObjects || Array.isArray(a) !== Array.isArray(b)) {
    if (canonical(a) !== canonical(b)) out.push(`${prefix || "(root)"}`);
    return out;
  }
  if (Array.isArray(a)) {
    if (a.length !== b.length) out.push(`${prefix}.length (${a.length} vs ${b.length})`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) diffPaths(a[i], b[i], `${prefix}[${i}]`, out);
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) diffPaths(a[key], b[key], prefix ? `${prefix}.${key}` : key, out);
  return out;
};
const describe = (difference) => {
  const be = runResult(difference, "be"), fe = runResult(difference, "fe");
  if (be.ok && fe.ok && canonical(be.value) === canonical(fe.value)) return "same values, key order differs only";
  if (be.ok && fe.ok && be.value && fe.value && typeof be.value === "object" && typeof fe.value === "object") {
    const paths = diffPaths(be.value, fe.value);
    return `different values at: ${paths.slice(0, 8).join(", ")}${paths.length > 8 ? ` (+${paths.length - 8} more)` : ""}`;
  }
  return null;
};

// Every name exported by both modules.
const shared = Object.keys(backend).filter((name) => name in frontend).sort();
const sharedFunctions = shared.filter((name) => typeof backend[name] === "function" && typeof frontend[name] === "function");
const uncovered = sharedFunctions.filter((name) => !CASES.some(([label]) => label.startsWith(name)));

const differences = [];
let checks = 0;
for (const [label, fn] of CASES) {
  checks += 1;
  const be = run(backend, fn);
  const fe = run(frontend, fn);
  if (JSON.stringify(be) !== JSON.stringify(fe)) differences.push({ label, be, fe });
}
function runResult(difference, side) { return difference[side]; }

console.log(`Planner parity: ${checks} checks over ${new Set(CASES.map(([label]) => label.split(/[( ]/)[0])).size} shared names.`);
console.log(`Shared exports: ${shared.length} (${sharedFunctions.length} functions).`);
if (uncovered.length) console.log(`No case written for: ${uncovered.join(", ")}`);
console.log("");

if (!differences.length) {
  console.log("All compared calls returned the same result.");
  process.exit(0);
}

console.log(`${differences.length} difference(s):\n`);
for (const difference of differences) {
  console.log(`--- ${difference.label}`);
  const nature = describe(difference);
  if (nature) console.log(`  nature  : ${nature}`);
  console.log(`  backend : ${shorten(show(difference.be))}`);
  console.log(`  frontend: ${shorten(show(difference.fe))}`);
  console.log("");
}
process.exit(1);
