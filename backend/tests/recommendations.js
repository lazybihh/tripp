import assert from "node:assert/strict";
import Destination, { defaultDestinations, withStarterRecommendations } from "../models/Destination.js";

import { normalizeRecommendationPlaces, recommendations, seedRecommendations } from "../../shared/planner/recommendations.js";
import { reviewRecommendation } from "../../src/services/recommendationService.js";
import defaults, { checkTrip, DEFAULT_PLANNER_RULES as rules } from "../../src/services/plannerService.js";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/tripper_test";
process.env.JWT_SECRET ||= "test-only-secret-not-for-production";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
const { checkDestinations, saveDestinations } = await import("../routes/destinationRoutes.js");
// Exercise the fixed sample timetables from inside their booking window.
const { mock } = await import("node:test");
mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-13T12:00:00") });

const visitOnly = normalizeRecommendationPlaces({
  places: [{ id: "beach", legacyPlaceIds: ["gallery-beach"], activities: [] }],
  recommendedPackages: [{ activities: ["gallery-beach:retired"] }],
});
assert.deepEqual(visitOnly.recommendedPackages[0].activities, ["beach"]);

for (const id of ["goa", "manali", "kerala"]) {
  const stored = defaultDestinations.find(d => d.id === id);
  const offline = seedRecommendations({ id, published: true, planner: defaults[id] }, true);
  for (const destination of [stored, offline]) {
    const packages = recommendations(destination.planner);
    assert.equal(packages.length, 3);
    assert.equal(new Set(packages.map(p => p.pickupCityId)).size, 3);
    for (const item of packages) {
      const { issue, estimate } = reviewRecommendation(destination, item, rules);
      assert.equal(issue, "", id + " " + item.pickupCityId + " " + issue);
      const { trip } = estimate;
      assert.equal(trip.pickup.cityId, item.pickupCityId);
      assert.equal(trip.hotel.id, item.hotelId);
      assert.equal(trip.outbound.transportOption, item.transportOption);
      assert.equal(trip.return.transportOption, item.returnTransportOption);
      assert.deepEqual(trip.activities, item.activities);
      assert.ok(estimate.total > 0);
      assert.ok(checkTrip(destination, trip, rules).ok);
    }
  }
  const copy = JSON.parse(JSON.stringify(stored));
  copy.slug ||= id;
  checkDestinations([copy]);
  copy.planner.recommendedPackages[1].days = "invalid";
  assert.throws(() => checkDestinations([copy]), /whole number/);
  copy.planner.recommendedPackages = [];
  copy.planner.recommendedPackage = null;
  assert.deepEqual(recommendations(withStarterRecommendations(copy).planner), []);
}
// Exercise the save handler without writing to a real collection.
const saved = [];
mock.method(Destination, "bulkWrite", async operations => {
  saved.push(...operations.slice(1).map(op => JSON.parse(JSON.stringify(op.replaceOne.replacement.data))));
});
const rows = defaultDestinations.filter(d => d.planner?.recommendedPackages?.length).map(d => ({ ...d, slug: d.slug || d.id }));
await saveDestinations({ body: rows }, { json() {} });
assert.equal(saved.length, 3);
for (const destination of saved) {
  const packages = recommendations(withStarterRecommendations(destination).planner);
  assert.equal(packages.length, 3);
  for (const item of packages) assert.equal(reviewRecommendation(destination, item, rules).issue, "");
}
mock.restoreAll();
mock.timers.reset();
console.log("All nine recommendations passed for server and offline inventory.");
