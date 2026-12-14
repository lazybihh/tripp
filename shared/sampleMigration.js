// One safe migration for the starter sample data. It is shared by the server startup and by
// `npm run migrate:samples`, so both paths change the same fields in the same way.
//
// Rules:
//   - rates change once, to 70% rounded down to ₹10, and only when the saved value still equals
//     the starter value. An admin price is kept.
//   - meal text is removed from legacy inclusions; real amenities stay.
//   - expired sample ticket dates move to the next weeks; admin dates stay.
//   - new Goa starter activities are added once. A deleted starter activity is not recreated.
import { cleanInclusions } from "./planner/amenities.js";
import { scaleSampleDestination } from "./planner/sampleData.js";
import { datePlusDays, SAMPLE_DATES_VERSION, sampleAvailableDates } from "./planner/sampleDates.js";
import {
  GOA_ACTIVITY_POLICY_VERSION, GOA_ACTIVITY_VERSION, goaActivityPolicy, goaActivitySamples,
  seedGoaBothMeals, starterTicketPricing,
} from "./goaSeedInventory.js";

const slug = (value) => String(value || "").toLowerCase().trim()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function cleanHotelInclusions(planner, report) {
  let changed = false;
  const hotels = (planner.hotels || []).map((hotel) => {
    const inclusions = cleanInclusions(hotel.inclusions);
    if (inclusions === hotel.inclusions) return hotel;
    const removed = (hotel.inclusions || []).filter((item) => !inclusions.includes(item));
    removed.forEach((item) => report.push(`inclusions: ${hotel.name || hotel.id}: removed "${item}"`));
    changed = true;
    return { ...hotel, inclusions };
  });
  return changed ? { ...planner, hotels } : planner;
}

function refreshSampleDates(planner, today, report) {
  if (!Array.isArray(planner.transport)) return planner;
  if (planner.sampleDatesVersion === SAMPLE_DATES_VERSION) return planner;
  const packages = Array.isArray(planner.recommendedPackages) ? planner.recommendedPackages
    : planner.recommendedPackage ? [planner.recommendedPackage] : [];
  const transport = planner.transport.map((ticket) => {
    if (!Array.isArray(ticket.availableDates) || !ticket.availableDates.length) return ticket;
    const dates = sampleAvailableDates(ticket.availableDates, today);
    if (!dates.length) return ticket;
    // A sample run date needs a matching return date on the same route, or the round trip cannot be booked.
    const returns = packages
      .filter((item) => item.transportOption?.startsWith(`${ticket.id}::`) &&
        (item.returnTransportOption || item.transportOption).startsWith(`${ticket.id}::`))
      .flatMap((item) => dates.map((date) => datePlusDays(date, Math.max(0, (Number(item.days) || 1) - 1))));
    const nextDates = [...new Set([...dates, ...returns])].sort();
    report.push(`dates: ${ticket.name || ticket.id}: ${nextDates[0]} to ${nextDates[nextDates.length - 1]}`);
    return { ...ticket, availableDates: nextDates };
  });
  return { ...planner, transport, sampleDatesVersion: SAMPLE_DATES_VERSION };
}

function addGoaActivities(planner, report) {
  if (planner.goaActivityVersion === GOA_ACTIVITY_VERSION) return planner;
  const samples = goaActivitySamples();
  let changed = false;
  const places = (planner.places || []).map((place) => {
    const spec = samples.find((row) => row.id === place.id ||
      row.aliases.some((alias) => slug(alias) === slug(place.name)) || slug(row.name) === slug(place.name));
    if (!spec) return place;
    const activityIds = new Set((place.activities || []).map((item) => String(item.id)));
    const activityNames = new Set((place.activities || []).map((item) => slug(item.name)));
    const added = spec.activities
      .filter((item) => !activityIds.has(item.id) && !activityNames.has(slug(item.name)))
      .map((item) => ({ ...item, pricing: starterTicketPricing(item.costPerPerson) }));
    if (!added.length) return place;
    added.forEach((item) => report.push(`activities: ${place.name}: added "${item.name}"`));
    changed = true;
    return { ...place, activities: [...(place.activities || []), ...added] };
  });
  return { ...planner, places, goaActivityVersion: GOA_ACTIVITY_VERSION, ...(changed ? {} : {}) };
}

// A starter activity saved without a minimum age lets a small child join it. Fill the sample age
// once, and add the child policy when the activity has a price but no bands. An admin price,
// an admin-set age and an admin-added activity are kept.
function applyGoaActivityPolicy(planner, report) {
  if (planner.goaActivityPolicyVersion === GOA_ACTIVITY_POLICY_VERSION) return planner;
  const samples = goaActivityPolicy();
  let changed = false;
  const places = (planner.places || []).map((place) => {
    const spec = samples.find((row) => row.id === place.id ||
      slug(row.name) === slug(place.name) || row.aliases.some((alias) => slug(alias) === slug(place.name)));
    if (!spec) return place;
    let placeChanged = false;
    const activities = (place.activities || []).map((activity) => {
      const item = spec.activities.find((row) => row.id === activity.id ||
        row.aliases.some((alias) => slug(alias) === slug(activity.name)));
      if (!item) return activity;
      let next = activity;
      if (next.minAge === undefined || next.minAge === null || next.minAge === "") {
        const minAge = next.pricing?.minAge ?? item.minAge;
        if (minAge > 0 || next.pricing?.minAge === 0) {
          next = { ...next, minAge };
          report.push(`age: ${place.name} / ${activity.name}: minimum age ${minAge}`);
        }
      }
      if (next.pricing === undefined || next.pricing === null) {
        const price = Math.max(0, Number(next.costPerPerson) || 0);
        next = { ...next, pricing: starterTicketPricing(price) };
        report.push(`pricing: ${place.name} / ${activity.name}: ${price > 0 ? `adult and child rates for ₹${price}` : "free"}`);
      }
      if (next !== activity) placeChanged = true;
      return next;
    });
    if (!placeChanged) return place;
    changed = true;
    return { ...place, activities };
  });
  return { ...planner, places, goaActivityPolicyVersion: GOA_ACTIVITY_POLICY_VERSION, ...(changed ? {} : {}) };
}

// Meal selections on a recommendation. A sample package without a saved choice gets the
// vegetarian option of every meal the hotel offers, so the package price is complete.
function fillPackageMeals(planner, report) {
  const packages = Array.isArray(planner.recommendedPackages) ? planner.recommendedPackages : null;
  const single = planner.recommendedPackage;
  const fill = (item) => {
    if (!item || Array.isArray(item.foodSelections)) return item;
    const hotel = (planner.hotels || []).find((row) => row.id === item.hotelId);
    if (!hotel?.meals) return { ...item, foodSelections: [] };
    const meals = Object.entries(hotel.meals)
      .filter(([, rates]) => Number(rates?.veg) >= 0)
      .map(([meal]) => `${hotel.id}-${meal.toLowerCase()}-veg`);
    report.push(`meals: ${hotel.name}: set ${meals.length} vegetarian meal(s) on a recommendation`);
    return { ...item, foodSelections: meals };
  };
  if (packages) {
    const next = packages.map(fill);
    return next.some((item, index) => item !== packages[index]) ? { ...planner, recommendedPackages: next, recommendedPackage: next[0] } : planner;
  }
  if (!single) return planner;
  const next = fill(single);
  return next === single ? planner : { ...planner, recommendedPackage: next };
}

export function migrateSampleDestination(destination, seed, { today = new Date() } = {}) {
  const report = [];
  const planner = destination?.planner;
  if (!planner || typeof planner !== "object") return { data: destination, changed: false, report };

  let next = { ...planner };
  next = cleanHotelInclusions(next, report);
  next = addGoaActivities(next, report);
  next = applyGoaActivityPolicy(next, report);
  next = refreshSampleDates(next, today, report);
  next = fillPackageMeals(next, report);

  const scaled = scaleSampleDestination({ ...destination, planner: next }, seed);
  scaled.changes.forEach((entry) => report.push(`rate: ${entry.label}: ₹${entry.from} to ₹${entry.to}`));
  scaled.skipped.forEach((entry) => report.push(`skipped: ${entry.label}: ${entry.reason} (₹${entry.value})`));

  const updated = seedGoaBothMeals(destination.id, scaled.destination.planner);
  if (updated !== scaled.destination.planner) report.push("meals: seeded Goa Both rates");
  const data = { ...scaled.destination, planner: updated };
  return { data, changed: JSON.stringify(data) !== JSON.stringify(destination), report };
}
