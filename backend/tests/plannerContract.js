// Contract golden for the pricing/check wrappers' edge inputs. Separate from plannerGolden.json,
// which stays read-only. Records both sides, so a later move cannot silently change either one.
// Re-recording is deliberately awkward: node tests/plannerContract.js --record with ALLOW_GOLDEN_UPDATE=1.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const goldenPath = path.join(here, "plannerContractGolden.json");
const load = (relative) => import(pathToFileURL(path.join(here, relative)).href);

const backend = await load("../utils/plannerRules.js");
const frontend = await load("../../src/services/plannerService.js");
const { default: plannerDefaults } = await load("../../src/services/plannerService.js");

const RULES = backend.DEFAULT_PLANNER_RULES;
const DESTINATION_IDS = ["goa", "manali", "jaipur", "kerala", "rishikesh"];
const DAY_VALUES = [null, "abc", "5", 0, -1, 2.5];

const startOfToday = (() => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; })();
function localDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function normalize(value) {
  if (value instanceof Date) return { $dateOffsetDays: Math.round((value - startOfToday) / 86400000) };
  if (typeof value === "number" && !Number.isFinite(value)) return { $number: String(value) };
  if (value === undefined) return { $undefined: true };
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) out[key] = normalize(value[key]);
    return out;
  }
  return value;
}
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
const shorten = (value) => {
  const text = JSON.stringify(value);
  return text.length > 200 ? text.slice(0, 200) + "…" : text;
};

function run(api, fn, ...args) {
  try {
    return normalize(api[fn](...structuredClone(args)));
  } catch (error) {
    return normalize({ $threw: { name: error.name, status: error.status, message: String(error.message).split("\n")[0] } });
  }
}

const names = (planner) => (planner.interests || []).map((item) => item.name).filter(Boolean);
function baseSelection(planner) {
  const hotel = planner.hotels[0];
  const room = (hotel.rooms || [])[0];
  const ride = planner.transport[0];
  const rideClass = (ride.classes || [])[0];
  return {
    days: 3,
    travellers: 2,
    adults: 2,
    kids: 0,
    hotelId: hotel.id,
    roomId: room && room.id,
    transportId: ride.id,
    transportClassId: rideClass && rideClass.id,
    pickupCityId: ride.pickupId || "",
    pickupType: "none",
    interests: names(planner).slice(0, 2),
  };
}
function baseTrip(planner) {
  return {
    days: 3,
    date: localDate(RULES.minDaysAhead + 20),
    budget: RULES.budgetTiers[2].label,
    stay: planner.hotels[0].type,
    transport: "Any",
    interests: names(planner).slice(0, 2),
    adults: 2,
    kids: 0,
    travellers: 2,
    pickup: { cityId: "", address: "", ownTransport: false },
  };
}

const cases = [];
function add(id, fn, ...args) {
  cases.push({ id, fn, args });
}

for (const id of DESTINATION_IDS) {
  const destination = { id, slug: id, name: id, planner: plannerDefaults[id] };
  const planner = plannerDefaults[id];
  const selection = baseSelection(planner);
  const trip = baseTrip(planner);

  for (const days of DAY_VALUES) {
    add(`days-${String(days)}:${id}:cost`, "getTripCostBreakdown", destination, { ...selection, days });
    add(`days-${String(days)}:${id}:check`, "checkTrip", destination, { ...trip, days });
  }

  for (const [index, place] of (planner.places || []).entries()) {
    if (!place?.id) continue;
    add(`place-${index}:${id}:cost`, "getTripCostBreakdown", destination, { ...selection, activities: [place.id] });
    add(`place-${index}:${id}:check`, "checkTrip", destination, { ...trip, activities: [place.id] });
  }
}

const results = cases.map((testCase) => {
  const be = run(backend, testCase.fn, ...testCase.args);
  const fe = run(frontend, testCase.fn, ...testCase.args);
  return { testCase, be, fe, same: canonical(be) === canonical(fe) };
});

const record = process.argv.includes("--record") && process.env.ALLOW_GOLDEN_UPDATE === "1";
if (record) {
  const golden = { version: 1, cases: {} };
  for (const { testCase, be, fe, same } of results) {
    golden.cases[testCase.id] = same
      ? { fn: testCase.fn, value: be }
      : { fn: testCase.fn, backend: be, frontend: fe };
  }
  fs.writeFileSync(goldenPath, JSON.stringify(golden) + "\n");
  console.log(`Contract golden written: ${results.length} cases (${results.filter((r) => !r.same).length} with two different contracts).`);
  process.exit(0);
}

if (!fs.existsSync(goldenPath)) {
  console.error("Missing backend/tests/plannerContractGolden.json (read-only; recording needs --record and ALLOW_GOLDEN_UPDATE=1).");
  process.exit(1);
}
const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8"));
const known = golden.cases || {};
const mismatches = [];
let identical = 0;
let differing = 0;

for (const { testCase, be, fe, same } of results) {
  const entry = known[testCase.id];
  if (!entry) {
    mismatches.push({ id: testCase.id, side: "golden", expected: "a recorded case", actual: "missing" });
    continue;
  }
  if (entry.value !== undefined) {
    identical += 1;
    if (canonical(be) !== canonical(entry.value)) mismatches.push({ id: testCase.id, side: "backend", expected: entry.value, actual: be });
    if (canonical(fe) !== canonical(entry.value)) mismatches.push({ id: testCase.id, side: "frontend", expected: entry.value, actual: fe });
  } else {
    differing += 1;
    if (canonical(be) !== canonical(entry.backend)) mismatches.push({ id: testCase.id, side: "backend", expected: entry.backend, actual: be });
    if (canonical(fe) !== canonical(entry.frontend)) mismatches.push({ id: testCase.id, side: "frontend", expected: entry.frontend, actual: fe });
  }
  if (same !== (entry.value !== undefined)) {
    mismatches.push({ id: testCase.id, side: "both", expected: entry.value !== undefined ? "same result" : "two contracts", actual: same ? "same result" : "two contracts" });
  }
}

const currentIds = new Set(cases.map((testCase) => testCase.id));
for (const id of Object.keys(known)) {
  if (!currentIds.has(id)) mismatches.push({ id, side: "golden", expected: "no stale entries", actual: "case no longer exists" });
}

console.log(`Planner contract check: ${cases.length} cases, ${identical} identical on both sides, ${differing} with two contracts.`);
if (mismatches.length) {
  console.error(`\n${mismatches.length} mismatch(es):\n`);
  for (const mismatch of mismatches.slice(0, 12)) {
    console.error(`--- ${mismatch.id} [${mismatch.side}]`);
    console.error(`  expected: ${shorten(mismatch.expected)}`);
    console.error(`  actual  : ${shorten(mismatch.actual)}`);
  }
  if (mismatches.length > 12) console.error(`… and ${mismatches.length - 12} more.`);
  process.exit(1);
}
console.log("Every contract result matches backend/tests/plannerContractGolden.json.");
