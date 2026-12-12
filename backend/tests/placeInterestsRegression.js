import assert from "node:assert/strict";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/tripper_test";
process.env.JWT_SECRET ||= "test-only-secret-not-for-production";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";

const { migratePlaces, resolvePlaceActivityKeys } = await import("../../shared/migratePlaces.js");
const { checkTripCore } = await import("../../shared/planner/checkTrip.js");
const { withDefaults } = await import("../../shared/planner/ruleMerge.js");
const { defaultDestinations } = await import("../models/Destination.js");

const RULES = withDefaults({});
const localDate = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const tripFor = (planner, over = {}) => ({
  days: 3,
  date: localDate(RULES.minDaysAhead + 20),
  budget: RULES.budgetTiers[RULES.budgetTiers.length - 1].label,
  stay: planner.hotels[0].type,
  transport: "Any",
  interests: [],
  adults: 2,
  kids: 0,
  travellers: 2,
  pickup: { cityId: "", address: "", ownTransport: true },
  ...over,
});

const manali = defaultDestinations.find((d) => d.id === "manali");

// Cause A: an older row that lacks some interests.
const olderRow = structuredClone(manali);
delete olderRow.planner.placeCatalogVersion;
olderRow.planner.interests = olderRow.planner.interests.filter((i) =>
  ["Adventure", "Shopping", "Culture", "Nature"].includes(i.name));
const migrated = migratePlaces(olderRow);
for (const place of migrated.planner.places) {
  const key = `${place.id}:${place.activities[0].id}`;
  const result = checkTripCore(migrated, tripFor(migrated.planner, {
    activities: [key],
    interests: [place.interest],
  }), RULES, {}, () => 0);
  assert.equal(result.ok, true, `${place.name} must validate: ${result.message}`);
}
assert.deepEqual(migratePlaces(migrated), migrated, "migration must be idempotent");

// Cause B: two old ids that map to the same new place by interest.
const legacy = {
  id: "manali",
  name: "Manali",
  planner: {
    enabled: true,
    hotels: structuredClone(manali.planner.hotels),
    transport: structuredClone(manali.planner.transport),
    interests: [{ id: "interest-adventure", name: "Adventure" }],
    places: [
      { id: "place-solang-valley-1", name: "Old Solang", interest: "Adventure", activities: [] },
      { id: "place-manali-9", name: "Old Paragliding", interest: "Adventure", activities: [] },
    ],
  },
};
const legacyMigrated = migratePlaces(legacy);
const legacyKeys = ["place-solang-valley-1", "place-manali-9"];
assert.equal(resolvePlaceActivityKeys(legacyMigrated, legacyKeys).length, 1,
  "the reproduction must collapse both old ids onto one new place");
const legacyResult = checkTripCore(legacyMigrated, tripFor(legacyMigrated.planner, {
  activities: legacyKeys,
  interests: ["Adventure"],
}), RULES, {}, () => 0);
assert.equal(legacyResult.ok, true, `both old ids must validate: ${legacyResult.message}`);

const unknownResult = checkTripCore(legacyMigrated, tripFor(legacyMigrated.planner, {
  activities: ["place-does-not-exist"],
}), RULES, {}, () => 0);
assert.equal(unknownResult.ok, false, "an unknown activity key must still fail");
assert.match(unknownResult.message, /Choose only activities offered at this destination\./);

console.log("place interest regression tests passed");
