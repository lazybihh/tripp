import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

// These defaults let the static/backend checks run without connecting to MongoDB.
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/tripper_test';
process.env.JWT_SECRET ||= 'test-only-secret-not-for-production';
process.env.CLIENT_ORIGIN ||= 'http://localhost:5173';

const { withMealOptions } = await import("../../shared/planner/meals.js");
const { foodCostPerPerson } = await import("../../shared/planner/pricing.js");
const { validMealOptions } = await import("../../shared/planner/mealOptions.js");

const { requireText, isEmail, requireRating, validatePickup } = await import('../utils/validate.js');
const { checkDestinations, stripLegacyScheduleTimes, markPlacesEditedByAdmin } = await import('../routes/destinationRoutes.js');
const { normalizeDefaultPlaceCatalog, PLACE_CATALOG_VERSION } = await import('../../shared/defaultPlaceCatalog.js');
const { normalizeGoaInventory } = await import('../../shared/goaSeedInventory.js');
const { DEFAULT_PLANNER_RULES } = await import('../utils/plannerRules.js');
const { validatePlannerRules } = await import('../utils/plannerRules.js');
const { migratePlaces, resolvePlaceActivityKeys, rebuildTransportLeg, rebuildTripDetailsFromPlanner, optionalNumber, foodSelectionsWithDefaults, addTripDays } = await import('../../shared/migratePlaces.js');
const { checkTrip, getTripCostBreakdown, getPartyUnits, estimateTripCost, transportForPickup, canEditPickup } = await import('../utils/plannerRules.js');
const { applyMyBookingPickupUpdate, applyAdminBookingPickupUpdate, BOOKING_FIELDS, prepareBookingPickup, default: bookingRouter } = await import('../routes/bookingRoutes.js');
const { getSelectedCategorySlides } = await import('../../src/services/createTripModel.js');

assert.equal(requireText('  Goa  ', 'Destination'), 'Goa');
assert.equal(isEmail('hello@example.com'), true);
assert.equal(isEmail('not-an-email'), false);
assert.equal(requireRating(5), 5);
assert.equal(optionalNumber(''), undefined);
assert.equal(optionalNumber(null), undefined);
assert.equal(optionalNumber('not-number'), undefined);
assert.equal(optionalNumber(Infinity), undefined);
assert.equal(optionalNumber('3'), 3);
{
  const hotel = { id: "stay", meals: { Breakfast: { veg: 100, nonveg: 140 }, Lunch: { veg: 0 } } };
  assert.ok(validMealOptions(hotel.meals));
  assert.ok(!validMealOptions({ Dinner: { veg: -1 } }));
  const rebuild = foodSelections => rebuildTripDetailsFromPlanner({ hotels: [hotel] }, { hotel: hotel.id, foodSelections });
  for (const [ids, charge] of [
    [[], 0], [["stay-lunch-veg"], 0], [["stay-breakfast-nonveg"], 280],
    [["stay-breakfast-veg", "stay-breakfast-nonveg", "stay-lunch-veg"], 480],
  ]) {
    const { trip } = rebuild(ids);
    assert.deepEqual(trip.foodSelections, ids);
    assert.equal(foodCostPerPerson(hotel, trip, undefined, 2), charge);
  }
  assert.equal(rebuild(["stay-lunch-nonveg"]).ok, false);
  assert.equal(rebuild(["stay-dinner-veg"]).ok, false);
  assert.deepEqual(rebuild(["stay-veg"]).trip.foodSelections, ["stay-breakfast-veg", "stay-lunch-veg"]);
  const converted = withMealOptions({ id: "old", mealPlan: "Full board", vegPricePerPersonPerDay: 500.5 });
  assert.equal(Object.values(converted.meals).reduce((sum, item) => sum + item.veg, 0), 500.5);
}

assert.deepEqual(foodSelectionsWithDefaults([
  { id: 'meal-a', category: 'Meal', mode: 'pick-one', pricePerPersonPerDay: 100 },
  { id: 'meal-b', category: 'Meal', mode: 'pick-one', pricePerPersonPerDay: 200 },
  { id: 'drink', category: 'Drink', mode: 'add-on', pricePerPersonPerDay: 50 },
]), ['meal-a'], 'default food choices select the cheapest pick-one item only');
assert.deepEqual(foodSelectionsWithDefaults([
  { id: 'meal-a', category: 'Meal', mode: 'pick-one', pricePerPersonPerDay: 100 },
  { id: 'meal-b', category: 'Meal', mode: 'pick-one', pricePerPersonPerDay: 200 },
], ['meal-b']), ['meal-b'], 'customer food choices override the default within their category');
assert.equal(addTripDays('2026-12-02', 1), '2026-12-03');
assert.throws(() => requireRating(6), /Rating must be 1 to 5/);
assert.doesNotThrow(() => checkDestinations([{ id: 'goa', slug: 'goa', name: 'Goa' }]));
assert.doesNotThrow(() => checkDestinations([{
  id: 'goa', slug: 'goa', name: 'Goa',
  planner: { interests: [{ id: 'beaches', name: 'Beaches', image: 'https://example.com/beaches.jpg' }] },
}]), 'planner interest images pass destination validation');
assert.throws(() => checkDestinations([{
  id: 'goa', slug: 'goa', name: 'Goa',
  planner: { interests: [{ id: 'beaches', name: 'Beaches', image: 42 }] },
}]), /Planner interest image must be text/, 'non-text planner interest images are rejected');
assert.throws(() => checkDestinations([{ id: 'goa', slug: 'goa' }]), /Every destination needs/);
assert.doesNotThrow(() => validatePlannerRules(DEFAULT_PLANNER_RULES));
const { scheduleTimeError: beScheduleTimeError, DEFAULT_TIMING: beDefaultTiming } = await import('../utils/plannerRules.js');
assert.equal(beScheduleTimeError({}), '', 'backend default schedule settings pass scheduleTimeError');
assert.equal(beScheduleTimeError({ timing: { latestFirstActivity: '11:30 PM' } }), '', 'backend ignores legacy destination latestFirstActivity');
assert.throws(() => validatePlannerRules({
  ...DEFAULT_PLANNER_RULES,
  dayTimes: { ...DEFAULT_PLANNER_RULES.dayTimes, latestFirstActivity: '11:30 PM' },
}), /Latest first activity must be after Day starts and no later than Evening and night end/,
'backend validates latest first activity in the global rules');
assert.notEqual(beScheduleTimeError({ timing: { hotelCheckOutTime: 'not-a-time' } }), '', 'backend rejects invalid hotelCheckOutTime');
assert.equal(beScheduleTimeError({ timing: { hotelCheckOutTime: '11:00 AM' } }), '', 'backend accepts valid hotelCheckOutTime');

// Import every route module. This catches broken imports and
// verifies controller functions are available directly in route files.
const app = (await import('../server.js')).default;
const { getDraftData } = await import('../routes/tripDraftRoutes.js');
assert.deepEqual(getDraftData({ data: { destinationId: 'goa', budget: '₹25,000', unsupported: 'remove' } }),
  { destinationId: 'goa', budget: '₹25,000' }, 'draft data only keeps supported planning fields');
assert.throws(() => getDraftData({ data: [] }), /Trip draft data must be an object/);
assert.throws(() => getDraftData({ data: { destinationId: 'goa', note: 'x'.repeat(100_001) } }), /Trip draft is too large/);

// The default data lives in the models. Check it is present and that the starting planner
// rules saved in Settings still match the planner's built-in rules.
const { createDefaultData, backfillDestinationPickupTransport } = await import('../config/defaultData.js');
const { migrateSettingsDoc, migrateDestinationDoc } = await import('../scripts/migratePickup.js');
const { defaultSettings } = await import('../models/Settings.js');
const { defaultDestinations, defaultPlannerCatalogs } = await import('../models/Destination.js');
const { defaultExploreCategories } = await import('../models/ExploreContent.js');
assert.equal(typeof createDefaultData, 'function');
const legacyGoaForBackfill = {
  id: 'goa',
  planner: {
    transport: [
      { id: 'transport-goa-flight', mode: 'Flight', name: 'Flights to Goa', price: 5500, priceType: 'perPerson' },
      { id: 'transport-rental-car-cab-2', mode: 'Car', name: 'Rental Car / Cab', price: 1800, priceType: 'perPerson' },
    ],
  },
};
const backfilledGoa = backfillDestinationPickupTransport(legacyGoaForBackfill, defaultPlannerCatalogs.goa.transport);
assert.equal(backfilledGoa.planner.transport.find((t) => t.id === 'transport-goa-flight').pickupId, 'delhi');
assert.equal(backfilledGoa.planner.transport.find((t) => t.id === 'transport-rental-car-cab-2').pickupType, 'door');
assert.equal(backfilledGoa.planner.transport.some((t) => t.id === 'transport-goa-flight-mumbai' && t.pickupId === 'mumbai'), true);
assert.equal(defaultSettings.plannerRules, DEFAULT_PLANNER_RULES); // one backend copy, used by both
assert.equal(defaultDestinations.length, 8);
assert(defaultDestinations.every((destination) => !destination.gallery &&
  (destination.planner?.places || []).every((place) => Array.isArray(place.activities))));
const goaSeed = defaultDestinations.find((destination) => destination.id === 'goa');
assert.deepEqual(goaSeed.planner.interests.map((interest) => interest.name),
  ['Beaches', 'Nightlife', 'Relaxation', 'Adventure', 'Shopping', 'Culture']);
// the sample keeps at most 6 places, so every offered interest has at least one place
assert(goaSeed.planner.interests.every((interest) =>
  goaSeed.planner.places.some((place) => place.interest === interest.name)));
assert(goaSeed.planner.places.every((place) => place.activities.length >= 3));
assert(!goaSeed.planner.places.some((place) => place.interest === 'Water Sports' ||
  place.activities.some((activity) => activity.interest === 'Water Sports')));
assert(goaSeed.planner.hotels.every((hotel) => hotel.rooms?.length && hotel.inclusions?.length && hotel.mealPlan && hotel.foodMenu?.length),
  'Goa sample data fills the new room, meal and inclusion fields');
assert(goaSeed.planner.transport.every((item) => item.departTime && item.arriveTime && item.returnDepartTime && item.returnArriveTime &&
  item.classes?.every((ticketClass) => Number.isFinite(ticketClass.returnPrice))),
  'Goa sample data includes going and return details and prices');
assert(goaSeed.planner.recommendedPackage.hotelId && goaSeed.planner.recommendedPackage.transportOption &&
  goaSeed.planner.recommendedPackage.returnTransportOption && goaSeed.planner.recommendedPackage.activities.length,
  'Goa sample recommendation has a stay, both transport legs and activities');
assert.deepEqual(migratePlaces(goaSeed), goaSeed, 'Goa inventory migration must remain idempotent');
const goaNeedingNewSamples = {
  ...goaSeed,
  planner: {
    ...goaSeed.planner,
    goaInventoryVersion: 'goa-two-places-three-activities-v4',
    hotels: goaSeed.planner.hotels.map((hotel) => ({
      ...hotel, rooms: [], mealPlan: '', inclusions: [], foodMenu: [],
    })),
    transport: goaSeed.planner.transport.map((item) => ({
      ...item, departTime: '', arriveTime: '', returnDepartTime: '', returnArriveTime: '',
      classes: item.classes.map(({ returnPrice, ...ticketClass }) => ticketClass),
    })),
    recommendedPackage: { days: 2, hotelId: '', transportOption: '', returnTransportOption: '', activities: [] },
  },
};
const upgradedGoaSamples = migratePlaces(goaNeedingNewSamples);
assert(upgradedGoaSamples.planner.hotels.every((hotel) => hotel.rooms?.length && hotel.inclusions?.length && hotel.foodMenu?.length));
assert(upgradedGoaSamples.planner.transport.every((item) => item.departTime && item.returnDepartTime &&
  item.classes?.every((ticketClass) => Number.isFinite(ticketClass.returnPrice))));
assert(upgradedGoaSamples.planner.recommendedPackage.hotelId && upgradedGoaSamples.planner.recommendedPackage.activities.length);
const adminClearedGoa = {
  ...upgradedGoaSamples,
  planner: {
    ...upgradedGoaSamples.planner,
    hotels: upgradedGoaSamples.planner.hotels.map((hotel) => ({ ...hotel, inclusions: [] })),
  },
};
assert.equal(migratePlaces(adminClearedGoa).planner.hotels[0].inclusions.length, 0,
  'Goa sample migration does not refill fields cleared after the upgrade');
const manaliSeed = defaultDestinations.find((destination) => destination.id === 'manali');
assert(!manaliSeed.planner.hotels.some((hotel) => hotel.rooms),
  'Goa sample room data is not applied to other destinations');
// A fresh Plan form draft has no chosen hotel, room or ticket; it must still validate.
const freshPlanDraft = {
  date: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), days: 3,
  budget: DEFAULT_PLANNER_RULES.budgetTiers.at(-1).label, stay: manaliSeed.planner.hotels[0].type,
  transport: 'Any', interests: [], activities: [], adults: 2, kids: 0, travellers: 2,
  pickup: { ownTransport: true, cityId: '' },
};
assert.equal(freshPlanDraft.hotel, undefined);
assert.equal(freshPlanDraft.outbound, undefined);
assert.equal(freshPlanDraft.return, undefined);
assert.equal(checkTrip(manaliSeed, freshPlanDraft).ok, true, 'a fresh draft with no chosen stay or ticket validates');
assert.deepEqual(resolvePlaceActivityKeys(goaSeed, ['place-goa-baga-parasailing']), ['place-baga-beach:activity-parasailing']);
const categoryImageDestination = { planner: {
  interests: [
    { name: 'Beaches', image: 'beaches.jpg' },
    { name: 'Nature', image: 'nature.jpg' },
    { name: 'Culture' },
  ],
  places: [
    { id: 'shore', name: 'Quiet Shore', interest: 'Beaches', activities: [
      { id: 'swim', name: 'Swim', interest: 'Beaches' },
      { id: 'walk', name: 'Coastal walk', interest: 'Beaches' },
    ] },
    { id: 'woods', name: 'Forest', interest: 'Nature', activities: [] },
    { id: 'museum', name: 'Museum', interest: 'Culture', activities: [
      { id: 'tour', name: 'Museum tour', interest: 'Culture' },
    ] },
  ],
} };
assert.deepEqual(getSelectedCategorySlides(categoryImageDestination, ['shore:swim', 'shore:walk', 'museum:tour']), [
  { category: 'Beaches', image: 'beaches.jpg' },
], 'selected activities produce unique slides only for selected categories with images');
assert.deepEqual(getSelectedCategorySlides(categoryImageDestination, ['woods']), [
  { category: 'Nature', image: 'nature.jpg' },
], 'place-only selections use the place category');
assert.deepEqual(getSelectedCategorySlides(categoryImageDestination, undefined), [], 'older trips without selections have no category slides');
assert.deepEqual(Object.keys(defaultPlannerCatalogs), ['goa', 'manali', 'jaipur', 'kerala', 'rishikesh']);
assert.equal(defaultExploreCategories.length, 6);

const legacyGoa = {
  id: 'goa', name: 'Goa',
  gallery: [{ id: 'baga-place-link', name: 'Baga Beach', image: 'baga.jpg', place: { location: 'North Goa', tips: ['Go early'] } }],
  planner: { recommendedPackage: { activities: ['place-goa-baga-parasailing'] }, places: [
    { id: 'place-goa-baga-parasailing', name: 'Baga Beach Parasailing', interest: 'Beaches', entryCostPerPerson: 1800, durationHours: 1.5 },
    { id: 'baga-legacy-id', name: 'Baga Beach', interest: 'Beaches', entryCostPerPerson: 9999 },
    { id: 'nightlife-placeholder', name: 'Nightlife spot 1', interest: 'Nightlife', entryCostPerPerson: 0 },
  ] },
};
const migratedGoa = migratePlaces(legacyGoa);
assert.deepEqual(migratePlaces(migratedGoa), migratedGoa, 'place migration must be idempotent');
const baga = migratedGoa.planner.places.find((place) => place.name === 'Baga Beach');
assert.equal(baga.id, 'baga-place-link');
assert.equal(baga.location, 'North Goa');
assert(baga.activities.length >= 3, 'normalized Goa places include at least three activities');
assert.deepEqual(resolvePlaceActivityKeys(migratedGoa, ['place-goa-baga-parasailing']), ['baga-place-link:activity-parasailing']);
assert.deepEqual(resolvePlaceActivityKeys(migratedGoa, ['baga-legacy-id']), ['baga-place-link'], 'old place ids still resolve after merging the gallery');
assert.deepEqual(migratedGoa.planner.recommendedPackage.activities, ['baga-place-link:activity-parasailing']);
assert.deepEqual(resolvePlaceActivityKeys(migratedGoa, ['nightlife-placeholder']), [
  migratedGoa.planner.places.find((place) => place.name === 'Tito’s Lane').id,
]);

// Admin edits are final. The starter lists never replace places an admin saved, even when the version
// constant in the code is different.
const adminSavedManali = {
  id: 'manali', slug: 'manali', name: 'Manali',
  planner: {
    placeCatalogVersion: 'starter-six-places-three-activities-v1',
    placesEditedByAdmin: true,
    places: [{ id: 'place-admin-stop', name: 'Admin Stop', interest: 'Nature', activities: [
      { id: 'activity-admin-walk', name: 'Admin Walk', interest: 'Nature' },
    ] }],
  },
};
assert.equal(normalizeDefaultPlaceCatalog(adminSavedManali), adminSavedManali,
  'an admin-saved destination keeps its places when the starter version differs');
assert.deepEqual(migratePlaces(adminSavedManali).planner.places.map((place) => place.id), ['place-admin-stop'],
  'place migration keeps the places an admin saved');
const adminSavedGoa = {
  id: 'goa', name: 'Goa',
  planner: {
    goaInventoryVersion: 'goa-six-places-three-activities-v1', placesEditedByAdmin: true,
    places: [{ id: 'place-admin-beach', name: 'Admin Beach', interest: 'Beaches', activities: [] }],
  },
};
assert.equal(normalizeGoaInventory(adminSavedGoa), adminSavedGoa,
  'an admin-saved Goa keeps its places when the starter version differs');
assert.deepEqual(migratePlaces(adminSavedGoa).planner.places.map((place) => place.id), ['place-admin-beach'],
  'Goa migration keeps the places an admin saved');

// A destination the admin created keeps its places, even when its name is "Manali".
const newDestinationNamedManali = {
  id: 'destination-manali-view', slug: 'manali-view', name: 'Manali',
  planner: { places: [{ id: 'place-our-stop', name: 'Our Stop', interest: 'Nature', activities: [
    { id: 'activity-our-walk', name: 'Our Walk', interest: 'Nature' },
  ] }] },
};
assert.equal(normalizeDefaultPlaceCatalog(newDestinationNamedManali), newDestinationNamedManali,
  'a new destination named Manali keeps its own places');
const newNamedManaliOldVersion = { ...newDestinationNamedManali,
  planner: { ...newDestinationNamedManali.planner, placeCatalogVersion: 'starter-six-places-three-activities-v1' } };
assert.equal(normalizeDefaultPlaceCatalog(newNamedManaliOldVersion), newNamedManaliOldVersion,
  'a new destination named Manali keeps its own places when the starter version differs');
assert.deepEqual(migratePlaces(newNamedManaliOldVersion).planner.places.map((place) => place.id), ['place-our-stop'],
  'place migration keeps the places of a new destination named Manali');

// A seeded destination that the admin never saved still gets the starter list, and old ids still resolve.
const seededManaliOldVersion = { id: 'manali', planner: {
  placeCatalogVersion: 'starter-six-places-three-activities-v1',
  places: [{ id: 'place-legacy-valley', name: 'Legacy Valley', interest: 'Nature', activities: [] }],
} };
const upgradedSeededManali = normalizeDefaultPlaceCatalog(seededManaliOldVersion);
assert.equal(upgradedSeededManali.planner.placeCatalogVersion, PLACE_CATALOG_VERSION,
  'a seeded destination still gets the starter list');
assert(upgradedSeededManali.planner.places.some((place) => (place.legacyPlaceIds || []).includes('place-legacy-valley')),
  'old place ids still resolve after the starter list is applied');

// The backend save route marks a destination as admin-saved.
assert.equal(markPlacesEditedByAdmin({ id: 'goa', planner: { places: [] } }).planner.placesEditedByAdmin, true,
  'the destination save route sets the admin edit flag');
assert.deepEqual(markPlacesEditedByAdmin({ id: 'goa' }), { id: 'goa' },
  'a destination without a planner is unchanged');

const pricedDestination = { id: 'sample', planner: {
  enabled: true, minDays: 1, maxDays: 5,
  hotels: [{ id: 'stay', name: 'Sample Stay', type: 'Hotel', pricePerNight: 0, rating: 4 }],
  transport: [{ id: 'ride', name: 'Sample Ride', mode: 'Car', priceType: 'perTrip', price: 0 }],
  interests: [{ name: 'Beaches' }],
  places: [{ id: 'shore', name: 'Quiet Shore', interest: 'Beaches', entryCostPerPerson: 9000, activities: [
    { id: 'surf', name: 'Surfing', interest: 'Water Sports', durationHours: 2, costPerPerson: 1000, legacyIds: ['old-surf'] },
  ] }],
}};
const pricedTrip = {
  date: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10), days: 1,
  adults: 2, kids: 0, kidAges: [], travelType: 'Couple', stay: 'Hotel', transport: 'Car',
  budget: DEFAULT_PLANNER_RULES.budgetTiers.at(-1).label, interests: ['Beaches'],
  activities: ['shore:surf'],
};
assert.equal(getTripCostBreakdown(pricedDestination, pricedTrip).activities, 2000);
assert.equal(estimateTripCost(pricedDestination, pricedTrip), getTripCostBreakdown(pricedDestination, pricedTrip).total);
assert.equal(getTripCostBreakdown(pricedDestination, { ...pricedTrip, activities: ['shore'] }).activities, 18000,
  'a place visit charges its configured admission');
assert.equal(checkTrip(pricedDestination, { ...pricedTrip, activities: ['old-surf'] }).ok, true, 'old saved activity ids still resolve');
assert.equal(checkTrip(pricedDestination, { ...pricedTrip, activities: ['elsewhere:surf'] }).ok, false, 'an activity cannot be selected under another place');

const { roomQuote, bestRoomSetup } = await import('../../shared/planner/beds.js');
const { ticketQuote, activityQuote } = await import('../../shared/planner/tickets.js');
const familyHotel = { freeBedAge: 4, extraBedsPerRoom: 1, extraBedPricePerNight: 1200, childExtraBedPricePerNight: 900 };
const doubleRoom = { capacity: 2, maxGuests: 3, pricePerRoomPerNight: 3000, beds: { double: 1 } };
assert.equal(roomQuote(familyHotel, doubleRoom, { adults: 2, kidAges: [4] }, 1).nightly, 3000);
assert.equal(roomQuote(familyHotel, doubleRoom, { adults: 2, kidAges: [8] }, 1).nightly, 3900);
assert.equal(roomQuote(familyHotel, doubleRoom, { adults: 3, kidAges: [] }, 1).nightly, 4200);
assert.equal(roomQuote(familyHotel, doubleRoom, { adults: 2, kidAges: [2, 4] }, 1), null);
assert.equal(roomQuote(familyHotel, { ...doubleRoom, childExtraBedPricePerNight: 500 },
  { adults: 2, kidAges: [8] }, 1).nightly, 3500);
assert.equal(roomQuote(familyHotel, { ...doubleRoom, includedGuests: 1, additionalGuestPrice: 300, additionalChildPrice: 200 },
  { adults: 1, kidAges: [8] }, 1).nightly, 3200);
assert.equal(bestRoomSetup(familyHotel, [doubleRoom, { ...doubleRoom, beds: { double: 1, single: 1 }, pricePerRoomPerNight: 3700 }],
  { adults: 2, kidAges: [8] }).nightly, 3700);

const family = { adults: 2, kidAges: [4, 8], travellers: 4, totalUnits: 2.5 };
const childRates = { mode: 'age', bands: [
  { from: 0, to: 4, unit: 'fixed', amount: 0 }, { from: 5, to: 10, unit: 'percent', amount: 50 },
] };
assert.equal(ticketQuote(childRates, 800, family).total, 2000);
assert.equal(ticketQuote({ mode: 'group' }, 2500, family).total, 2500);
assert.equal(ticketQuote({ ...childRates, minAge: 5 }, 800, family).message, 'Available from age 5');
const familyActivities = { planner: { places: [{
  id: 'shore', name: 'Shore', entryCostPerPerson: 100, admissionPricing: { mode: 'same' },
  activities: [
    { id: 'tour', name: 'Tour', admission: 'separate', pricing: childRates, costPerPerson: 800 },
    { id: 'boat', name: 'Private boat', admission: 'included', pricing: { mode: 'group' }, costPerPerson: 2500 },
  ],
}] } };
assert.equal(activityQuote(familyActivities, { activities: ['shore:tour'] }, family).total, 2400);
assert.equal(activityQuote(familyActivities, { activities: ['shore', 'shore:tour', 'shore:boat'] }, family).total, 4500);
const { backfillStarterPricing } = await import('../config/defaultData.js');
const storedStarter = { planner: { placesEditedByAdmin: true, places: [{
  id: 'shore', name: 'Custom title', entryCostPerPerson: 100,
  activities: [{ id: 'tour', costPerPerson: 900 }, { id: 'boat', costPerPerson: 2500, pricing: { mode: 'group' } }],
}] } };
const filledStarter = backfillStarterPricing(storedStarter, familyActivities.planner);
assert.equal(filledStarter.planner.places[0].name, 'Custom title');
assert.equal(filledStarter.planner.places[0].admissionPricing.mode, 'age');
assert.equal(filledStarter.planner.places[0].activities[0].pricing, undefined, 'changed price keeps legacy pricing until reviewed');
assert.equal(filledStarter.planner.places[0].activities[1].pricing.mode, 'group');
assert.equal(backfillStarterPricing(filledStarter, familyActivities.planner), filledStarter);

const roomAndReturnDestination = { ...pricedDestination, planner: {
  ...pricedDestination.planner,
  hotels: [{ id: 'room-hotel', name: 'Room Hotel', type: 'Hotel', rooms: [
    { id: 'family-room', label: 'Family room', capacity: 2, pricePerRoomPerNight: 1000, available: true },
  ], mealPlan: 'Breakfast', foodMenu: [
    { id: 'veg', name: 'Vegetarian', category: 'Dinner', mode: 'pick-one', pricePerPersonPerDay: 100 },
    { id: 'nonveg', name: 'Non-vegetarian', category: 'Dinner', mode: 'pick-one', pricePerPersonPerDay: 150 },
    { id: 'drink', name: 'Juice', category: 'Drinks', mode: 'add-on', pricePerPersonPerDay: 50 },
  ] }],
  transport: [
    { id: 'going', name: 'Going', mode: 'Train', direction: 'checkin', price: 100, priceType: 'perTrip' },
    { id: 'returning', name: 'Returning', mode: 'Train', direction: 'checkout', price: 90, returnPrice: 150, priceType: 'perTrip' },
  ],
}};
const roomAndReturnTrip = {
  ...pricedTrip, days: 2, hotel: 'room-hotel', roomTypeId: 'family-room', rooms: 2,
  adults: 2, kids: 2, kidAges: [3, 8], travellers: 4, travelType: 'Family', transport: 'Train',
  outbound: { transportOption: 'going::' }, return: { transportOption: 'returning::' },
  foodSelections: ['room-hotel-veg'], activities: [],
};
const newBreakdown = getTripCostBreakdown(roomAndReturnDestination, roomAndReturnTrip);
assert.equal(newBreakdown.rooms, 2, 'room capacity includes all travelers');
assert.equal(newBreakdown.stay, 2000, 'stay uses rooms × nights × room rate');
assert.equal(newBreakdown.transportOutbound, 250, 'outbound price is multiplied by counted traveller units');
assert.equal(newBreakdown.transportReturn, 375, 'return price override is multiplied by counted traveller units');
assert.equal(newBreakdown.food, 500, 'the chosen diet uses its per-day rate, trip days and party units');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, foodSelections: ['room-hotel-nonveg'] }).food, 750,
  'the non-veg diet uses its own price');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, foodSelections: ['veg', 'drink'] }).food, 500,
  'old food-menu ids fall back to the veg diet');
const clearedReturnDestination = { ...roomAndReturnDestination, planner: { ...roomAndReturnDestination.planner,
  transport: roomAndReturnDestination.planner.transport.map((item) => item.id === 'returning' ? { ...item, returnPrice: '' } : item),
}};
assert.equal(getTripCostBreakdown(clearedReturnDestination, { ...roomAndReturnTrip, return: { transportOption: 'returning::' }, foodSelections: [] }).transportReturn, 225,
  'an empty return price falls back to the outbound price');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, return: { transportOption: 'returning::' }, foodSelections: [] }).food, 500,
  'empty food choices default to the veg diet');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: '', days: 2 }).rooms, 2,
  'an empty room count falls back to the minimum room count');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: null, days: 2 }).rooms, 2,
  'a null room count falls back to the minimum room count');
const dayTripBreakdown = getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, days: 1, rooms: 0 });
assert.equal(dayTripBreakdown.stay, 0, 'day trips have no overnight room cost');
assert.equal(dayTripBreakdown.rooms, 0, 'day trips do not require a room');
assert.equal(getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, days: 1, rooms: 51 }).rooms, 0, 'day trip room counts are ignored by the price breakdown');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, days: 1, rooms: 51, travelType: 'Family', transport: 'Train' }).ok, true, 'day trips ignore room count validation');
const classTransport = { id: 'class-ride', name: 'Class Ride', mode: 'Train', direction: 'both', price: 500, returnPrice: 700,
  classes: [{ id: 'seat', name: 'Seat', price: 300, returnPrice: 450 }] };
assert.equal(rebuildTransportLeg({ transport: [classTransport] }, 'class-ride::seat', 'checkout').price, 450,
  'ticket-class return price overrides item and going price');
assert.equal(rebuildTransportLeg({ transport: [classTransport] }, 'class-ride::seat', 'checkin').price, 300);
assert.equal(rebuildTransportLeg({ transport: [classTransport] }, 'class-ride::seat', 'checkout').name, 'Class Ride',
  'server transport details are rebuilt from inventory rather than client display fields');
assert.equal(rebuildTransportLeg({ transport: [{ id: 'item-return', name: 'Item return', mode: 'Bus', direction: 'both', price: 100, returnPrice: 150 }] }, 'item-return::', 'checkout').price, 150,
  'item return price is used when no ticket classes exist');
assert.equal(rebuildTransportLeg({ transport: [{ id: 'item-return', name: 'Item return', mode: 'Bus', direction: 'both', price: 100, returnPrice: '' }] }, 'item-return::', 'checkout').price, 100,
  'a cleared item return price falls back to the going price');
assert.equal(rebuildTransportLeg({ transport: [{ ...classTransport, classes: [{ id: 'seat', name: 'Seat', price: 300, returnPrice: null }] }] }, 'class-ride::seat', 'checkout').price, 300,
  'an empty class return price falls back to that class outbound price');
const serverTripDetails = rebuildTripDetailsFromPlanner(roomAndReturnDestination.planner, {
  hotel: { id: 'room-hotel', name: 'Client supplied hotel' }, mealPlan: 'Client supplied meal plan',
  outbound: { transportOption: 'going::', name: 'Fake train', price: 1, departTime: '00:00' },
  return: { transportOption: 'returning::', name: 'Fake return', price: 1, departTime: '00:00' },
  date: '2026-12-02', days: 3, foodSelections: [], transportName: 'Fake transport', transportPrice: 1,
}, 4);
assert.equal(serverTripDetails.ok, true);
assert.equal(serverTripDetails.trip.hotel.name, 'Room Hotel');
assert.equal(serverTripDetails.trip.mealPlan, 'Breakfast');
assert.deepEqual(serverTripDetails.trip.foodSelections, ['room-hotel-veg'], 'server defaults select the veg diet for a hotel with meals');
assert.equal(serverTripDetails.trip.outbound.name, 'Going');
assert.equal(serverTripDetails.trip.outbound.price, 100);
assert.equal(serverTripDetails.trip.return.name, 'Returning');
assert.equal(serverTripDetails.trip.return.price, 150);
assert.equal(serverTripDetails.trip.return.date, '2026-12-04');
assert.equal(serverTripDetails.trip.transportPrice, 400);
assert.equal(rebuildTripDetailsFromPlanner(roomAndReturnDestination.planner, { outbound: { transportOption: 'missing::' } }).ok, false,
  'the server rejects transport keys missing from destination inventory');
assert.equal(getPartyUnits(roomAndReturnTrip).countedGuests, 3, 'room count ignores children in zero-factor age bands');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: 1 }).ok, false, 'server rules reject too few rooms');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: '' }).ok, true, 'an empty room count validates as the minimum required rooms');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: null }).ok, true, 'a null room count validates as the minimum required rooms');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: 51 }).ok, false, 'server rules reject room counts above 50');
assert.equal(checkTrip(roomAndReturnDestination, { ...roomAndReturnTrip, foodSelections: ['room-hotel-veg', 'room-hotel-nonveg'] }).ok, false, 'pick-one food categories reject multiple choices');
const legacyHotelDestination = { ...pricedDestination, planner: { ...pricedDestination.planner,
  hotels: [{ id: 'old-stay', name: 'Old Stay', type: 'Hotel', pricePerPersonPerDay: 1000 }],
}};
assert.equal(getTripCostBreakdown(legacyHotelDestination, { ...pricedTrip, days: 3, hotel: 'old-stay', rooms: 1 }).stay, 4000,
  'legacy hotels migrate to a capacity-two room at twice the old per-person rate');
assert.equal(getTripCostBreakdown(legacyHotelDestination, { ...pricedTrip, days: 3, hotel: 'old-stay', rooms: 1 }).rooms, 1);
const legacyTransportDestination = { ...legacyHotelDestination, planner: { ...legacyHotelDestination.planner,
  transport: [{ id: 'old-ride', name: 'Old Ride', mode: 'Car', price: 100, priceType: 'perPerson' }],
}};
assert.equal(checkTrip(legacyTransportDestination, { ...pricedTrip, hotel: 'old-stay', transport: 'Car', transportOption: 'old-ride::' }).ok, true,
  'old transport options without direction or schedule times remain accepted');
const bothWaysDestination = { ...legacyHotelDestination, planner: { ...legacyHotelDestination.planner,
  transport: [{ id: 'same-ride', name: 'Same Ride', mode: 'Car', direction: 'both', price: 120, priceType: 'perPerson' }],
}};
const bothWaysBreakdown = getTripCostBreakdown(bothWaysDestination, { ...pricedTrip, hotel: 'old-stay', transport: 'Car', transportOption: 'same-ride::' });
assert.equal(bothWaysBreakdown.transportOutbound, 240);
assert.equal(bothWaysBreakdown.transportReturn, 240, 'return fare defaults to the outbound fare');
assert.equal(getTripCostBreakdown(legacyHotelDestination, { ...pricedTrip, hotel: 'old-stay', days: 2 }).food, 0,
  'a room-only hotel with no meal plan charges no food');
const explicitFreeMealDestination = { ...pricedDestination, planner: { ...pricedDestination.planner,
  hotels: [{ id: 'free-meals', name: 'Free Meals', type: 'Hotel', mealPlan: 'Breakfast',
    vegPricePerPersonPerDay: 0, nonVegPricePerPersonPerDay: 400,
    rooms: [{ id: 'free-room', label: 'Standard', capacity: 2, pricePerRoomPerNight: 1000 }] }],
}};
assert.equal(getTripCostBreakdown(explicitFreeMealDestination, { ...pricedTrip, hotel: 'free-meals', days: 2, foodSelections: ['free-meals-veg'] }).food, 0,
  'an explicit zero veg price stays free instead of using the default');
assert.equal(getTripCostBreakdown(explicitFreeMealDestination, { ...pricedTrip, hotel: 'free-meals', days: 2, foodSelections: ['free-meals-nonveg'] }).food, 400 * 2 * 2,
  'a non-veg price is charged per person per day');
const overCapDestination = { ...pricedDestination, planner: { ...pricedDestination.planner,
  hotels: [{ id: 'costly', name: 'Costly Stay', type: 'Hotel', rooms: [{ id: 'costly-room', label: 'Standard', capacity: 2, pricePerRoomPerNight: 15000 }] }],
  transport: [{ id: 'free-ride', name: 'Free Ride', mode: 'Car', direction: 'both', price: 0 }],
}};
assert.equal(checkTrip(overCapDestination, { ...pricedTrip, days: 2, hotel: 'costly', roomTypeId: 'costly-room', rooms: 1, transport: 'Car', budget: DEFAULT_PLANNER_RULES.budgetTiers[0].label, outbound: { transportOption: 'free-ride::' }, return: { transportOption: 'free-ride::' } }).ok, false,
  'server trip rules reject a server-calculated total above the chosen budget cap');

// Phase 1 pickup tests: (a) city filter, (b) address required for cab, (c) unknown city rejected
const pickupDestination = {
  ...pricedDestination,
  planner: {
    ...pricedDestination.planner,
    transport: [
      { id: 'del-flight', name: 'Delhi Flight', mode: 'Flight', pickupId: 'delhi', pickupType: 'none', price: 4000, priceType: 'perPerson', active: true },
      { id: 'bom-flight', name: 'Mumbai Flight', mode: 'Flight', pickupId: 'mumbai', pickupType: 'none', price: 3000, priceType: 'perPerson', active: true },
      { id: 'draft-flight', name: 'Draft Flight', mode: 'Flight', pickupId: 'delhi', pickupType: 'none', price: 2000, priceType: 'perPerson', active: false },
      { id: 'local-cab', name: 'Private Cab', mode: 'Car', pickupId: '', pickupType: 'door', doorPickupFee: 300, price: 1500, priceType: 'perTrip', active: true },
    ],
  },
};
assert.deepEqual(
  transportForPickup(pickupDestination.planner.transport, 'delhi').map((t) => t.id),
  ['del-flight', 'local-cab'],
  '(a) city filter returns matching city items and any-city items, excluding drafts and other cities'
);
assert.deepEqual(
  transportForPickup(pickupDestination.planner.transport, 'delhi', true).map((t) => t.id),
  ['local-cab'],
  '(a) ownTransport returns only any-city local transport'
);
assert.equal(
  checkTrip(pickupDestination, { ...pricedTrip, transport: 'Flight', outbound: { transportOption: 'bom-flight::' }, pickup: { cityId: 'delhi' } }).ok,
  false,
  '(a) checkTrip rejects transport from a different pickup city'
);
assert.equal(
  checkTrip(pickupDestination, { ...pricedTrip, transport: 'Car', outbound: { transportOption: 'local-cab::' }, pickup: { cityId: 'delhi' } }).ok,
  true,
  '(b) checkTrip allows door-pickup cab without address at the plan stage'
);
assert.equal(
  checkTrip(pickupDestination, { ...pricedTrip, transport: 'Car', outbound: { transportOption: 'local-cab::' }, pickup: { cityId: 'delhi' } }, DEFAULT_PLANNER_RULES, { requirePickupAddress: true }).ok,
  false,
  '(b) checkTrip requires pickup address and phone for door-pickup cab at booking stage'
);
assert.equal(
  checkTrip(pickupDestination, {
    ...pricedTrip,
    transport: 'Car',
    outbound: { transportOption: 'local-cab::' },
    pickup: { cityId: 'delhi', address: { line: '12 MG Road, Connaught Place', landmark: 'Near Metro', pincode: '110001' }, contactPhone: '9876543210' },
  }, DEFAULT_PLANNER_RULES, { requirePickupAddress: true }).ok,
  true,
  '(b) checkTrip accepts valid door-pickup address and phone at booking stage'
);
assert.throws(
  () => validatePickup({ cityId: 'atlantis' }, DEFAULT_PLANNER_RULES),
  /Choose a valid pickup city/,
  '(c) validatePickup rejects unknown pickup city'
);
assert.equal(
  checkTrip(pickupDestination, { ...pricedTrip, pickup: { cityId: 'atlantis' } }).ok,
  false,
  '(c) checkTrip rejects unknown pickup city'
);

// Phase 5a pickup edit cutoff & validation tests
const editableBooking = {
  id: 'BK-PICKUP-1',
  date: '2026-12-20',
  pickupConfirmed: false,
  pickupCityId: 'delhi',
  pickupCity: 'Delhi',
  pickupAddress: { line: '12 MG Road, Connaught Place', landmark: 'Near Metro', pincode: '110001' },
  pickupContactPhone: '9876543210',
  pickup: { ownTransport: false, cityId: 'delhi', cityName: 'Delhi', address: { line: '12 MG Road, Connaught Place', landmark: 'Near Metro', pincode: '110001' }, contactPhone: '9876543210' },
};
const beforeCutoff = new Date('2026-12-17T12:00:00');
const afterCutoff = new Date('2026-12-18T12:00:00');
assert.equal(canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, beforeCutoff).ok, true, 'pickup edit allowed before cutoff');
await applyMyBookingPickupUpdate(editableBooking, {
  address: { line: '45 Park Street, South Delhi', landmark: 'Gate 2', pincode: '110016' },
  contactPhone: '9988776655',
}, DEFAULT_PLANNER_RULES, beforeCutoff);
assert.equal(editableBooking.pickupAddress.pincode, '110016', 'pickup edit updates address and PIN before cutoff');
assert.equal(editableBooking.pickupContactPhone, '9988776655', 'pickup edit updates contact phone before cutoff');

assert.equal(canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, afterCutoff).ok, false, 'pickup edit rejected after cutoff');
await assert.rejects(
  () => applyMyBookingPickupUpdate(editableBooking, { address: { line: '45 Park Street, South Delhi', pincode: '110016' }, contactPhone: '9988776655' }, DEFAULT_PLANNER_RULES, afterCutoff),
  /Contact support to change pickup details/,
  'backend route helper rejects pickup edit after cutoff'
);

const confirmedBooking = { ...editableBooking, pickupConfirmed: true };
assert.equal(canEditPickup(confirmedBooking, DEFAULT_PLANNER_RULES, beforeCutoff).ok, false, 'pickup edit rejected when pickupConfirmed is true');
await assert.rejects(
  () => applyMyBookingPickupUpdate(confirmedBooking, { address: { line: '45 Park Street, South Delhi', pincode: '110016' }, contactPhone: '9988776655' }, DEFAULT_PLANNER_RULES, beforeCutoff),
  /Contact support to change pickup details/,
  'backend route helper rejects pickup edit when pickupConfirmed'
);

await assert.rejects(
  () => applyMyBookingPickupUpdate({ ...editableBooking }, { address: { line: '45 Park Street, South Delhi', pincode: '123' }, contactPhone: '9988776655' }, DEFAULT_PLANNER_RULES, beforeCutoff),
  /Pickup PIN code must be 6 digits/,
  'invalid PIN is rejected on pickup edit'
);

// Phase 5c admin pickup confirm & edit route tests
const adminPickupLayer = bookingRouter.stack.find((layer) => layer.route?.path === '/:id/pickup' && layer.route?.methods?.patch);
assert.ok(adminPickupLayer, 'PATCH /:id/pickup route is registered');
assert.ok(adminPickupLayer.route.stack.some((s) => s.name === 'adminOnly'), 'PATCH /:id/pickup is protected by adminOnly');

const adminTargetBooking = { ...confirmedBooking };
await applyAdminBookingPickupUpdate(adminTargetBooking, {
  address: { line: '99 Connaught Circus, Block B', landmark: 'Opposite Gate 1', pincode: '110002' },
  contactPhone: '9811223344',
  pickupConfirmed: false,
}, DEFAULT_PLANNER_RULES);
assert.equal(adminTargetBooking.pickupAddress.pincode, '110002', 'admin can edit pickup address even when previously confirmed');
assert.equal(adminTargetBooking.pickupConfirmed, false, 'admin can toggle pickupConfirmed');

await applyAdminBookingPickupUpdate(adminTargetBooking, { pickupConfirmed: true }, DEFAULT_PLANNER_RULES);
assert.equal(adminTargetBooking.pickupConfirmed, true, 'admin can mark pickupConfirmed true');

await assert.rejects(
  () => applyAdminBookingPickupUpdate({ ...adminTargetBooking }, { address: { line: 'Short', pincode: '110002' }, contactPhone: '9811223344' }, DEFAULT_PLANNER_RULES),
  /Pickup address line is required/,
  'admin pickup edit still enforces address validation'
);
await assert.rejects(
  () => applyAdminBookingPickupUpdate({ ...adminTargetBooking }, { pickupConfirmed: 'yes' }, DEFAULT_PLANNER_RULES),
  /pickupConfirmed must be true or false/,
  'admin pickupConfirmed rejects non-boolean'
);

// The frontend keeps its OWN copy of the planner code. When the frontend folder sits next to the backend,
// check that both copies still give the same answers (change them together). The backend itself never needs it.
const frontendPlanner = new URL('../../src/services/plannerService.js', import.meta.url);
if (existsSync(frontendPlanner)) {
  const fe = await import(frontendPlanner.href);
  const be = await import('../utils/plannerRules.js');
  assert.deepEqual(be.DEFAULT_PLANNER_RULES, fe.DEFAULT_PLANNER_RULES);
  assert.deepEqual(be.withDefaults({ transportBuffers: { Flight: { toHotel: 15 } } }), fe.withDefaults({ transportBuffers: { Flight: { toHotel: 15 } } }));
  assert.equal(be.getMinDate(), fe.getMinDate());
  assert.equal(be.getMaxDate(), fe.getMaxDate());
  assert.deepEqual(fe.default.goa.interests.map((interest) => interest.name), goaSeed.planner.interests.map((interest) => interest.name));
  assert.deepEqual(fe.getDefaultFoodSelections(roomAndReturnDestination.planner.hotels[0].foodMenu),
    foodSelectionsWithDefaults(roomAndReturnDestination.planner.hotels[0].foodMenu), 'client and server use the same default food selections');
  assert.deepEqual(fe.default.goa.places.map((place) => [place.name, place.activities.length]),
    goaSeed.planner.places.map((place) => [place.name, place.activities.length]));
  for (const item of defaultDestinations) {
    const destination = { ...item, slug: item.id, planner: item.planner || defaultPlannerCatalogs[item.id] };
    if (!destination.planner) continue;
    const trip = { days: 3, adults: 2, kids: 1, kidAges: [8], interests: [], stay: 'Any', transport: 'Any' };
    assert.deepEqual(be.getTripCostBreakdown(destination, trip), fe.getTripCostBreakdownCore(destination, trip), 'cost breakdown differs for ' + item.id);
    assert.deepEqual(be.getPartyUnits(trip), fe.getPartyUnits(trip));
    assert.deepEqual(be.normalizeTripParty(trip), fe.normalizeTripParty(trip));
  }
  assert.deepEqual(be.getTripCostBreakdown(roomAndReturnDestination, roomAndReturnTrip),
    fe.getTripCostBreakdownCore(roomAndReturnDestination, roomAndReturnTrip), 'room, meal and return-leg costs match across both copies');
  assert.deepEqual(be.getTripCostBreakdown(clearedReturnDestination, { ...roomAndReturnTrip, return: { transportOption: 'returning::' }, foodSelections: [] }),
    fe.getTripCostBreakdownCore(clearedReturnDestination, { ...roomAndReturnTrip, return: { transportOption: 'returning::' }, foodSelections: [] }), 'cleared return-price and default-food costs match across both copies');
  assert.deepEqual(be.getTripCostBreakdown(legacyHotelDestination, { ...pricedTrip, days: 3, hotel: 'old-stay', rooms: 1 }),
    fe.getTripCostBreakdownCore(legacyHotelDestination, { ...pricedTrip, days: 3, hotel: 'old-stay', rooms: 1 }), 'legacy hotel pricing matches across both copies');
  assert.equal(fe.getHotelRoomTypes(legacyHotelDestination.planner.hotels[0])[0].id, 'legacy-room', 'legacy room IDs are stable');
  assert.equal(fe.getBestMatchTripSelection(roomAndReturnDestination, { ...roomAndReturnTrip, rooms: 3 }, Infinity).rooms, 3,
    'the recommended match preserves the traveller room count as a minimum');
  const frontendDayTrip = fe.getTripCostBreakdownCore(roomAndReturnDestination, { ...roomAndReturnTrip, days: 1, rooms: 0 });
  assert.deepEqual(be.getTripCostBreakdown(roomAndReturnDestination, { ...roomAndReturnTrip, days: 1, rooms: 0 }), frontendDayTrip,
    'day-trip zero-night rules match across both copies');
  assert.deepEqual(be.getTripCostBreakdown(bothWaysDestination, { ...pricedTrip, hotel: 'old-stay', transport: 'Car', transportOption: 'same-ride::' }),
    fe.getTripCostBreakdownCore(bothWaysDestination, { ...pricedTrip, hotel: 'old-stay', transport: 'Car', transportOption: 'same-ride::' }), 'default return-fare costs match across both copies');

  // Phase 2 parity: pickup city filtering, active:false filtering, doorPickupFee and best-match
  assert.deepEqual(
    fe.transportForPickup(pickupDestination.planner.transport, 'delhi').map((t) => t.id),
    be.transportForPickup(pickupDestination.planner.transport, 'delhi').map((t) => t.id),
    'frontend and backend transportForPickup match for a pickup city'
  );
  assert.deepEqual(
    fe.transportForPickup(pickupDestination.planner.transport, 'delhi', true).map((t) => t.id),
    be.transportForPickup(pickupDestination.planner.transport, 'delhi', true).map((t) => t.id),
    'frontend and backend transportForPickup match for ownTransport'
  );
  const doorPickupTrip = {
    ...pricedTrip,
    transport: 'Car',
    outbound: { transportOption: 'local-cab::' },
    return: { transportOption: 'local-cab::' },
    pickup: { cityId: 'delhi', address: { line: '12 MG Road, Connaught Place', pincode: '110001' }, contactPhone: '9876543210' },
  };
  const beDoorBreakdown = be.getTripCostBreakdown(pickupDestination, doorPickupTrip);
  const feDoorBreakdown = fe.getTripCostBreakdownCore(pickupDestination, doorPickupTrip);
  assert.equal(beDoorBreakdown.doorPickup, 600, 'doorPickupFee is added once per leg (going + return)');
  assert.deepEqual(beDoorBreakdown, feDoorBreakdown, 'doorPickup breakdown and total match across frontend and backend');
  const mumbaiBestMatch = fe.getBestMatchTripSelection(pickupDestination, { ...pricedTrip, pickup: { cityId: 'mumbai' } }, Infinity);
  assert.equal(mumbaiBestMatch.outbound.itemId, 'local-cab', 'best-match respects pickup city filter (cheapest eligible Mumbai/any-city option)');
  const delhiBestMatch = fe.getBestMatchTripSelection({
    ...pickupDestination,
    planner: {
      ...pickupDestination.planner,
      transport: [
        { id: 'draft-flight', name: 'Draft Flight', mode: 'Flight', pickupId: 'delhi', pickupType: 'none', price: 100, priceType: 'perPerson', active: false },
        { id: 'del-flight', name: 'Delhi Flight', mode: 'Flight', pickupId: 'delhi', pickupType: 'none', price: 4000, priceType: 'perPerson', active: true },
        { id: 'bom-flight', name: 'Mumbai Flight', mode: 'Flight', pickupId: 'mumbai', pickupType: 'none', price: 500, priceType: 'perPerson', active: true },
      ],
    },
  }, { ...pricedTrip, pickup: { cityId: 'delhi' } }, Infinity);
  assert.equal(delhiBestMatch.outbound.itemId, 'del-flight', 'best-match ignores active:false drafts and other cities');
  const ownTransportTrip = { ...pricedTrip, pickup: { ownTransport: true } };
  const beOwnBreakdown = be.getTripCostBreakdown(pickupDestination, ownTransportTrip);
  const feOwnBreakdown = fe.getTripCostBreakdownCore(pickupDestination, ownTransportTrip);
  assert.equal(beOwnBreakdown.transport, 0, 'ownTransport skips intercity transport cost');
  assert.equal(beOwnBreakdown.transportOutbound, 0, 'ownTransport has zero outbound transport cost');
  assert.equal(beOwnBreakdown.transportReturn, 0, 'ownTransport has zero return transport cost');
  assert.equal(beOwnBreakdown.doorPickup, 0, 'ownTransport has zero doorPickup cost');
  assert.deepEqual(beOwnBreakdown, feOwnBreakdown, 'ownTransport breakdown matches across frontend and backend');
  const ownBestMatch = fe.getBestMatchTripSelection(pickupDestination, ownTransportTrip, Infinity);
  assert.equal(ownBestMatch.outbound, null, 'ownTransport best-match does not add any local item for outbound');
  assert.equal(ownBestMatch.returnLeg, null, 'ownTransport best-match does not add any local item for return');
  assert.equal(ownBestMatch.breakdown.transport, 0, 'ownTransport best-match has zero transport cost');

  const goaDoorPlanTrip = {
    date: pricedTrip.date,
    days: 3,
    adults: 2,
    kids: 0,
    kidAges: [],
    travelType: 'Couple',
    stay: 'Hotel',
    transport: 'Car',
    budget: DEFAULT_PLANNER_RULES.budgetTiers.at(-1).label,
    interests: [],
    activities: [],
    outbound: { transportOption: 'transport-rental-car-cab-2::goa-car-hatchback' },
    return: { transportOption: 'transport-rental-car-cab-2::goa-car-hatchback' },
    pickup: { ownTransport: false, cityId: 'delhi', cityName: 'Delhi', address: { line: '', landmark: '', pincode: '' }, contactPhone: '' },
  };
  assert.equal(be.checkTrip(goaSeed, goaDoorPlanTrip).ok, true, 'Goa from Delhi with door-pickup cab and empty address passes at plan stage (backend)');
  assert.equal(fe.checkTrip(goaSeed, goaDoorPlanTrip).ok, true, 'Goa from Delhi with door-pickup cab and empty address passes at plan stage (frontend)');
  assert.equal(be.checkTrip(goaSeed, goaDoorPlanTrip, DEFAULT_PLANNER_RULES, { requirePickupAddress: true }).ok, false, 'Goa from Delhi with door-pickup cab and empty address fails at booking stage (backend)');
  assert.equal(fe.checkTrip(goaSeed, goaDoorPlanTrip, DEFAULT_PLANNER_RULES, { requirePickupAddress: true }).ok, false, 'Goa from Delhi with door-pickup cab and empty address fails at booking stage (frontend)');

  // Phase 6: CSV formula injection neutralisation
  assert.equal(fe.formatCsvCell('=SUM(A1)'), '"\'=SUM(A1)"', 'CSV neutralises leading =');
  assert.equal(fe.formatCsvCell('  +cmd|calc'), '"\'  +cmd|calc"', 'CSV neutralises leading + after whitespace');
  assert.equal(fe.formatCsvCell('-1+1'), '"\'-1+1"', 'CSV neutralises leading -');
  assert.equal(fe.formatCsvCell('@evil'), '"\'@evil"', 'CSV neutralises leading @');
  assert.equal(fe.formatCsvCell('12, "MG" Road\nDelhi'), '"12, ""MG"" Road\nDelhi"', 'CSV escapes double quotes and wraps commas/newlines');

  // Phase 6: Migration script unit tests (idempotent, preserves prices/classes, adds missing routes)
  const legacySettings = { plannerRules: { foodPerPersonPerDay: 750 } };
  const migSettings1 = migrateSettingsDoc(legacySettings);
  assert.equal(migSettings1.changed, true);
  assert.equal(migSettings1.plannerRules.foodPerPersonPerDay, 750, 'migration preserves existing settings');
  assert.equal(migSettings1.plannerRules.pickupCities.length, 10, 'migration adds 10 default pickupCities');
  assert.equal(migSettings1.plannerRules.pickupEditDaysBefore, 2, 'migration adds pickupEditDaysBefore');
  assert.equal(migrateSettingsDoc({ plannerRules: migSettings1.plannerRules }).changed, false, 'settings migration is idempotent');

  const legacyGoaForMigrate = {
    planner: {
      transport: [
        { id: 'transport-rental-car-cab-2', mode: 'Car', name: 'Custom Cab', price: 2222, priceType: 'perPerson', classes: [{ id: 'c1', name: 'Hatch', price: 2222 }] },
        { id: 'custom-non-seed-bus', mode: 'Bus', name: 'Custom Bus', price: 900, priceType: 'perPerson' },
      ],
    },
  };
  const migDest1 = migrateDestinationDoc(legacyGoaForMigrate, 'goa');
  assert.equal(migDest1.changed, true);
  assert.equal(migDest1.itemsUpdated, 2);
  assert.ok(migDest1.routesAdded >= 3, 'migration adds missing city-specific seed routes');
  const migratedCab = migDest1.data.planner.transport.find((t) => t.id === 'transport-rental-car-cab-2');
  const migratedNonSeed = migDest1.data.planner.transport.find((t) => t.id === 'custom-non-seed-bus');
  assert.equal(migratedCab.price, 2222, 'migration never overwrites existing prices');
  assert.equal(migratedCab.pickupType, 'door', 'seeded item takes pickupType from seed');
  assert.equal(migratedCab.doorPickupFee, 300, 'seeded item takes doorPickupFee from seed');
  assert.equal(migratedNonSeed.pickupType, 'none', 'non-seed item defaults pickupType to none');
  assert.equal(migratedNonSeed.pickupId, '', 'non-seed item defaults pickupId to empty string');
  assert.equal(migratedNonSeed.doorPickupFee, 0, 'non-seed item defaults doorPickupFee to 0');
  assert.equal(migratedNonSeed.active, true, 'non-seed item defaults active to true');
  const migDest2 = migrateDestinationDoc(migDest1.data, 'goa');
  assert.equal(migDest2.changed, false, 'destination migration is idempotent');
  assert.equal(migDest2.itemsSkipped, migDest1.data.planner.transport.length);
  const startupFirst = backfillDestinationPickupTransport(legacyGoaForMigrate, defaultPlannerCatalogs.goa.transport);
  assert.equal(migrateDestinationDoc(startupFirst, 'goa').changed, false, 'migrate:pickup is idempotent after startup backfill');

  // Fix 2 & 3: BOOKING_FIELDS strips direct pickup* fields; createBooking requires pickup.ownTransport or valid pickup.cityId
  for (const field of ['pickupCityId', 'pickupCity', 'pickupAddress', 'pickupContactPhone']) {
    assert.equal(BOOKING_FIELDS.includes(field), false, `BOOKING_FIELDS excludes ${field}`);
  }
  assert.throws(
    () => prepareBookingPickup({}, goaSeed, DEFAULT_PLANNER_RULES),
    /Choose a pickup city or select own travel/,
    'createBooking requires pickup object'
  );
  assert.throws(
    () => prepareBookingPickup({ pickup: { ownTransport: false, cityId: '' } }, goaSeed, DEFAULT_PLANNER_RULES),
    /Choose a pickup city/,
    'createBooking requires cityId when ownTransport is false'
  );
  const validPrepared = prepareBookingPickup({ pickup: { ownTransport: true } }, goaSeed, DEFAULT_PLANNER_RULES);
  assert.equal(validPrepared.ownTransport, true, 'createBooking accepts ownTransport: true');

  // Fix 4 & 5: Asia/Kolkata cutoff and Cancelled/inactive booking lock
  const kolkataJustBefore = new Date('2026-12-17T18:29:59Z'); // 2026-12-17 23:59:59 IST
  const kolkataExactCutoff = new Date('2026-12-17T18:30:00Z'); // 2026-12-18 00:00:00 IST
  assert.equal(be.canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, kolkataJustBefore).ok, true, 'Asia/Kolkata cutoff allows 23:59:59 IST before cutoff day (backend)');
  assert.equal(fe.canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, kolkataJustBefore).ok, true, 'Asia/Kolkata cutoff allows 23:59:59 IST before cutoff day (frontend)');
  assert.equal(be.canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, kolkataExactCutoff).ok, false, 'Asia/Kolkata cutoff blocks 00:00:00 IST on cutoff day (backend)');
  assert.equal(fe.canEditPickup(editableBooking, DEFAULT_PLANNER_RULES, kolkataExactCutoff).ok, false, 'Asia/Kolkata cutoff blocks 00:00:00 IST on cutoff day (frontend)');
  assert.equal(be.canEditPickup({ ...editableBooking, status: 'Cancelled' }, DEFAULT_PLANNER_RULES, kolkataJustBefore).ok, false, 'cancelled booking blocks pickup edit');
  assert.equal(fe.canEditPickup({ ...editableBooking, isActive: false }, DEFAULT_PLANNER_RULES, kolkataJustBefore).ok, false, 'inactive booking blocks pickup edit');
  await assert.rejects(
    () => applyMyBookingPickupUpdate({ ...editableBooking, status: 'Cancelled' }, { address: { line: '45 Park Street, South Delhi', pincode: '110016' }, contactPhone: '9988776655' }, DEFAULT_PLANNER_RULES, kolkataJustBefore),
    /Contact support to change pickup details/,
    'backend pickup edit rejects Cancelled booking'
  );

  // Phase 6: Old draft and old booking without pickup
  const oldDraftWithoutPickup = {
    ...pricedTrip,
    hotel: 'stay',
    outbound: { transportOption: 'ride::' },
    return: { transportOption: 'ride::' },
  };
  assert.equal(be.checkTrip(pricedDestination, oldDraftWithoutPickup).ok, true, 'old draft without pickup passes checkTrip');
  assert.equal(fe.checkTrip(pricedDestination, oldDraftWithoutPickup).ok, true, 'old draft without pickup passes frontend checkTrip');
  assert.ok(be.getTripCostBreakdown(pricedDestination, oldDraftWithoutPickup), 'old draft without pickup prices cleanly');
  const oldBookingWithoutPickup = { id: 'BK-OLD-1', date: '2026-12-25', destination: 'Goa', totalBudget: 12000 };
  assert.equal(be.canEditPickup(oldBookingWithoutPickup, DEFAULT_PLANNER_RULES).ok, false, 'old booking without pickup does not crash canEditPickup');
  assert.equal(fe.canEditPickup(oldBookingWithoutPickup, DEFAULT_PLANNER_RULES).ok, false, 'old booking without pickup does not crash frontend canEditPickup');

  // Phase 6 QA matrix against migrated Goa data:
  // 1. City with transport (Mumbai -> Goa has flight & train)
  const mumbaiRoutes = fe.transportForPickup(goaSeed.planner.transport, 'mumbai').filter((t) => t.pickupId === 'mumbai');
  assert.ok(mumbaiRoutes.length >= 2, 'QA: city with transport (Mumbai -> Goa) has routes');
  // 2. City without transport (Chennai -> Goa has 0 city-specific routes)
  const chennaiRoutes = fe.transportForPickup(goaSeed.planner.transport, 'chennai').filter((t) => t.pickupId === 'chennai');
  assert.equal(chennaiRoutes.length, 0, 'QA: city without transport (Chennai -> Goa) has 0 city routes');
  // 3. Cab with address vs empty address
  assert.equal(be.checkTrip(goaSeed, { ...goaDoorPlanTrip, pickup: { ownTransport: false, cityId: 'delhi', cityName: 'Delhi', address: { line: '12 MG Road, Connaught Place', landmark: '', pincode: '110001' }, contactPhone: '9876543210' } }, DEFAULT_PLANNER_RULES, { requirePickupAddress: true }).ok, true, 'QA: cab with valid address passes at booking');
  // 4. Own travel
  const goaOwnTrip = { ...goaDoorPlanTrip, outbound: undefined, return: undefined, pickup: { ownTransport: true } };
  assert.equal(fe.getTripCostBreakdown(goaSeed, goaOwnTrip).transport, 0, 'QA: own travel has 0 transport cost');
  // 5. Change city after picking a ticket (Mumbai flight rejected when city changed to Delhi)
  assert.equal(be.checkTrip(goaSeed, { ...goaDoorPlanTrip, outbound: { transportOption: 'transport-goa-flight-mumbai::goa-flight-bom-economy' }, pickup: { cityId: 'delhi' } }).ok, false, 'QA: changing city invalidates other-city ticket');

  // Schedule review fixes: (a) defaults validate, (b) seeded destinations validate, (c) timing parity,
  // (d) 400-run differential test without context, (e) scenarios 1-12 on Goa.
  assert.equal(fe.scheduleTimeError(fe.scheduleSettings({})), '', '(a) frontend default schedule settings pass scheduleTimeError');
  assert.equal(beScheduleTimeError({}), '', '(a) backend default schedule settings pass scheduleTimeError');
  assert.equal(fe.scheduleTimeError({ timing: { hotelCheckOutTime: '11:00 AM' } }), '', '(a) frontend accepts valid hotelCheckOutTime');
  assert.notEqual(fe.scheduleTimeError({ timing: { hotelCheckOutTime: 'bad' } }), '', '(a) frontend rejects invalid hotelCheckOutTime');
  assert.match(fe.validatePlannerData({ minDays: 1, maxDays: 5, recommendedPackage: { extra: 1 } }), /return transport/, '(8) recommendedPackage message mentions return transport');

  for (const dest of defaultDestinations) {
    const withSlug = { ...dest, slug: dest.slug || dest.id };
    assert.doesNotThrow(() => checkDestinations([withSlug]), `(b) backend validator passes for ${dest.id}`);
    if (dest.planner?.enabled) {
      assert.equal(fe.validatePlannerData(withSlug.planner), '', `(b) frontend validatePlannerData passes for ${dest.id}`);
    }
  }
  assert.deepEqual(beDefaultTiming, fe.DEFAULT_SCHEDULE.timing, '(c) frontend and backend timing defaults match');

  const invalidDayTimes = {
    ...DEFAULT_PLANNER_RULES,
    dayTimes: { ...DEFAULT_PLANNER_RULES.dayTimes, morningEndsAt: '09:00 AM' },
  };
  assert.throws(() => validatePlannerRules(invalidDayTimes), /Day starts must be before Morning ends/, 'backend rejects out-of-order global day times');
  assert.match(fe.validatePlannerRules(invalidDayTimes), /Day starts must be before Morning ends/, 'frontend reports the same global day-time validation');
  assert.throws(() => validatePlannerRules({ ...DEFAULT_PLANNER_RULES, dayTimes: [] }), /Day times must be an object/,
    'backend rejects malformed day-times groups');
  assert.match(fe.validatePlannerRules({ ...DEFAULT_PLANNER_RULES, dayTimes: [] }), /Day times must be an object/,
    'frontend rejects malformed day-times groups');

  const legacyDestination = {
    ...goaSeed,
    slug: 'goa',
    planner: {
      ...goaSeed.planner,
      schedule: {
        dayStart: 'invalid legacy time',
        dayEnd: 'invalid legacy time',
        arrival: { checkInTime: '03:00 PM' },
        timing: {
          latestFirstActivity: 'invalid legacy time',
          eveningStartsAt: 'invalid legacy time',
          nightStartsAt: 'invalid legacy time',
          eveningEndsAt: 'invalid legacy time',
          hotelCheckOutTime: '11:30 AM',
          restMinutes: 30,
        },
        meals: {
          enabled: true,
          breakfast: { title: 'Breakfast', start: 'invalid legacy time', minutes: 45, text: 'At your hotel' },
          lunch: { title: 'Lunch', start: 'invalid legacy time', minutes: 60, text: 'Local lunch break' },
          dinner: { title: 'Dinner', start: 'invalid legacy time', minutes: 60, text: 'At your hotel' },
        },
      },
    },
  };
  assert.doesNotThrow(() => checkDestinations([legacyDestination]), 'legacy destination global times do not block destination saves');
  const legacyRead = fe.scheduleSettings(legacyDestination.planner, DEFAULT_PLANNER_RULES);
  assert.equal(legacyRead.dayStart, '10:00 AM', 'legacy destination day start is ignored in favor of global rules');
  assert.equal(legacyRead.timing.eveningStartsAt, '05:00 PM', 'legacy destination evening start is ignored in favor of global rules');
  assert.equal(legacyRead.meals.breakfast.start, '08:00 AM', 'legacy destination meal start is ignored in favor of global rules');
  const legacySaved = stripLegacyScheduleTimes(legacyDestination);
  assert.equal(Object.hasOwn(legacySaved.planner.schedule, 'dayStart'), false, 'destination save removes legacy day start');
  assert.equal(Object.hasOwn(legacySaved.planner.schedule.timing, 'eveningStartsAt'), false, 'destination save removes legacy evening start');
  assert.equal(Object.hasOwn(legacySaved.planner.schedule.meals.breakfast, 'start'), false, 'destination save removes legacy meal start');
  assert.equal(legacySaved.planner.schedule.timing.hotelCheckOutTime, '11:30 AM', 'destination save preserves local hotel check-out time');

  const makeDayTimeDestination = (name) => ({
    id: name.toLowerCase(),
    name,
    planner: {
      maxDays: 2,
      interests: [{ name: 'Scenic' }],
      places: [
        { id: `${name}-morning`, name: `${name} Morning place`, interest: 'Scenic', durationHours: 0.5, bestTimeOfDay: 'Morning' },
        { id: `${name}-afternoon`, name: `${name} Afternoon place`, interest: 'Scenic', durationHours: 0.5, bestTimeOfDay: 'Afternoon' },
      ],
      schedule: { gapMinutes: 0, meals: { enabled: false } },
    },
  });
  const customDayRules = {
    ...DEFAULT_PLANNER_RULES,
    dayTimes: { ...DEFAULT_PLANNER_RULES.dayTimes, morningEndsAt: '11:00 AM' },
  };
  const customSchedules = ['Goa', 'Manali'].map((name) => {
    const destination = makeDayTimeDestination(name);
    const result = fe.generateTripSchedule(destination, 1, ['Scenic'], customDayRules, undefined, { ownTransport: true });
    const rows = result.days[0].schedule;
    const morning = rows.find((row) => row.title === `${name} Morning place`);
    const afternoon = rows.find((row) => row.title === `${name} Afternoon place`);
    assert.ok(morning && fe.parseMinutes(morning.time) < 11 * 60, `${name} Morning place starts before the 11:00 AM boundary`);
    assert.ok(afternoon && fe.parseMinutes(afternoon.time) >= 11 * 60, `${name} Afternoon place starts at or after 11:00 AM`);
    const defaultRows = fe.generateTripSchedule(destination, 1, ['Scenic'], DEFAULT_PLANNER_RULES, undefined, { ownTransport: true }).days[0].schedule;
    const defaultAfternoon = defaultRows.find((row) => row.title === `${name} Afternoon place`);
    assert.equal(fe.parseMinutes(defaultAfternoon.time), 12 * 60, `${name} schedule uses noon when global rules are unchanged`);
    return rows;
  });
  assert.equal(customSchedules.length, 2, 'a global morning boundary affects plans for two destinations');

  // Verify seeded evening places have bestTimeOfDay and bestTime still holds seasons.
  const titosLane = goaSeed.planner.places.find((p) => p.name === 'Tito’s Lane');
  assert.equal(titosLane?.bestTimeOfDay, 'Evening', 'Tito\'s Lane has bestTimeOfDay Evening');
  assert.equal(goaSeed.planner.places.find((p) => p.name === 'Baga Beach')?.bestTime, 'November – February', 'bestTime continues to hold seasons');

  // (e) Scenario assertions on Goa data (plus no negative/wrapped clock times).
  const goaForSchedule = { ...goaSeed, slug: 'goa' };
  const scInterests = ['Beaches', 'Nightlife', 'Relaxation'];
  const assertCleanClockTimes = (planResult, label) => {
    for (const day of planResult.days) {
      for (const row of day.schedule) {
        assert.match(row.time, /^\d{2}:\d{2} (AM|PM)$/, `${label} Day ${day.day} "${row.title}" has valid clock time: ${row.time}`);
        assert.ok(!row.time.startsWith('-'), `${label} has no negative time`);
      }
    }
  };

  // 1. Bus arrive 2:00 PM, depart 6:00 PM, 3 days
  const sc1 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '02:00 PM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  assertCleanClockTimes(sc1, 'Scenario 1');
  assert.equal(sc1.days.some((day) => day.schedule.some((r) => r.title === 'Tito’s Lane' && fe.parseMinutes(r.time) >= 17 * 60)), true, 'Scenario 1 schedules nightlife in the evening');
  assert.equal(sc1.days[2].schedule.some((r) => r.title === 'Check-out'), true, 'Scenario 1 has Check-out on Day 3');
  assert.equal(sc1.days[2].schedule.some((r) => r.title === 'Departure'), true, 'Scenario 1 titles final row Departure');
  assert.equal(sc1.days[2].schedule.some((r) => r.title === 'Check-out and departure'), false, 'Scenario 1 avoids duplicate Check-out and departure title');

  // 2. Arrive 11:50 PM
  const sc2 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '11:50 PM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  assertCleanClockTimes(sc2, 'Scenario 2');
  assert.equal(sc2.days[0].activityCount, 0, 'Scenario 2 has no activities on Day 1');
  assert.equal(sc2.days[0].schedule.some((r) => r.title === 'Check-in and rest'), false, 'Scenario 2 skips past-midnight Check-in and rest row');

  // 3. Train arrive 7:00 AM on Day 2 (offset 1) + offset > trip length edge
  const sc3 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Train', arriveTime: '07:00 AM', arriveDayOffset: 1 }, returnLeg: { mode: 'Train', departTime: '06:00 PM' } }));
  assertCleanClockTimes(sc3, 'Scenario 3');
  assert.equal(sc3.days[0].activityCount, 0, 'Scenario 3 Day 1 is travel day');
  assert.match(sc3.days[0].note || '', /Day 2/, 'Scenario 3 Day 1 note mentions Day 2 arrival');
  assert.equal(sc3.days[1].schedule.some((r) => r.title === 'Arrival'), true, 'Scenario 3 puts Arrival on Day 2');
  const scAfterTrip = fe.generateTripSchedule(goaForSchedule, 2, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Train', arriveTime: '07:00 AM', arriveDayOffset: 3 }, returnLeg: { mode: 'Train', departTime: '06:00 PM' } }));
  assert.match(scAfterTrip.days[0].note || '', /after this 2-day trip ends/, 'offset larger than trip length reports ticket arrives after trip ends');
  assert.equal(scAfterTrip.days.every((d) => d.activityCount === 0 && !d.schedule.some((r) => r.title === 'Arrival')), true, 'arrival after trip ends schedules no Arrival or activities');

  // 4. Depart 9:00 AM
  const sc4 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '10:00 AM' }, returnLeg: { mode: 'Bus', departTime: '09:00 AM' } }));
  assertCleanClockTimes(sc4, 'Scenario 4');
  assert.equal(sc4.days[2].activityCount, 0, 'Scenario 4 has no activities on Day 3');
  assert.equal(sc4.days[2].schedule.find((r) => r.title === 'Leave the hotel')?.time, '08:10 AM', 'Scenario 4 leaves hotel at 08:10 AM');

  // 5. Depart 11:00 PM
  const sc5 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '10:00 AM' }, returnLeg: { mode: 'Bus', departTime: '11:00 PM' } }));
  assertCleanClockTimes(sc5, 'Scenario 5');
  assert.ok(sc5.days[2].activityCount >= 1, 'Scenario 5 fits activities before 11:00 PM departure');
  assert.equal(sc5.days[2].schedule.find((r) => r.title === 'Leave the hotel')?.time, '10:10 PM', 'Scenario 5 leaves hotel at 10:10 PM');

  // 6 & 7. No ticket times vs Own transport: both use the plain day window
  const sc6 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES);
  const sc7 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ ownTransport: true }));
  assertCleanClockTimes(sc6, 'Scenario 6');
  assert.deepEqual(sc6, sc7, 'Scenario 6 (no ticket times) and Scenario 7 (own transport) produce the same plan');
  assert.equal(sc6.days[0].schedule.some((r) => r.title === 'Arrival'), false, 'Scenario 6 shows no Arrival row without a ticket');
  assert.ok(sc6.days[0].schedule.filter((r) => r.activities).every((r) => fe.parseMinutes(r.time) >= 10 * 60),
    'Scenario 6 Day 1 starts at the 10:00 AM day window');
  assert.equal(sc6.days[2].schedule.some((r) => r.title === 'Departure' || r.title === 'Check-out' || r.title === 'Leave the hotel'), false,
    'Scenario 6 shows no departure rows without a ticket');
  assert.ok(sc6.days[2].schedule.filter((r) => r.activities).every((r) => fe.parseMinutes(r.time) < 18 * 60),
    'Scenario 6 last day stays inside the 6:00 PM day window');

  // 8. One-day trip (no hotel rows)
  const sc8 = fe.generateTripSchedule(goaForSchedule, 1, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '10:00 AM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  assertCleanClockTimes(sc8, 'Scenario 8');
  const forbiddenOneDay = ['Luggage drop and rest', 'Check-in', 'Check-in and rest', 'Check-out', 'Leave the hotel', 'Check-out and departure'];
  assert.equal(sc8.days[0].schedule.some((r) => forbiddenOneDay.includes(r.title)), false, 'Scenario 8 has no hotel rows on a 1-day trip');
  assert.equal(sc8.days[0].schedule.some((r) => r.title === 'Head to the station' && r.time === '05:10 PM'), true, 'Scenario 8 keeps buffered Head to the station row');
  assert.equal(sc8.days[0].schedule.some((r) => r.title === 'Departure' && r.time === '06:00 PM'), true, 'Scenario 8 keeps Departure row');

  // 9. Arrive 5:15 PM + Evening nightlife (Day 1 has the nightlife)
  const sc9 = fe.generateTripSchedule(goaForSchedule, 3, ['Nightlife', 'Beaches'], DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '05:15 PM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  assertCleanClockTimes(sc9, 'Scenario 9');
  assert.equal(sc9.days[0].schedule.some((r) => r.title === 'Tito’s Lane'), true, 'Scenario 9 schedules Evening nightlife on Day 1 after 5:15 PM arrival');
  const sc9BeachesOnly = fe.generateTripSchedule(goaForSchedule, 3, ['Beaches'], DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '05:15 PM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  assert.equal(sc9BeachesOnly.days[0].schedule.some((r) => r.title === 'Free time'), true, 'Scenario 9 with no fitting places shows Free time instead of check-in-only');
  assert.equal(Boolean(sc9BeachesOnly.days[0].note), false, 'Scenario 9 with no fitting places does not emit wrong check-in-only note');

  // 10. Flight depart 12:30 AM (Check-out and Leave the hotel move to Day N-1)
  const sc10 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Flight', arriveTime: '10:00 AM' }, returnLeg: { mode: 'Flight', departTime: '12:30 AM' } }));
  assertCleanClockTimes(sc10, 'Scenario 10');
  assert.equal(sc10.days[1].schedule.some((r) => r.title === 'Check-out' && r.time === '09:00 PM'), true, 'Scenario 10 puts Check-out on Day 2');
  assert.equal(sc10.days[1].schedule.some((r) => r.title === 'Leave the hotel' && r.time === '09:30 PM'), true, 'Scenario 10 puts Leave the hotel at 09:30 PM on Day 2');
  assert.deepEqual(sc10.days[2].schedule.map((r) => [r.time, r.title]), [['12:30 AM', 'Departure']], 'Scenario 10 Day 3 keeps only Departure at 12:30 AM');
  assert.match(sc10.days[2].note || '', /Day 2 \(09:30 PM\)/, 'Scenario 10 Day 3 note explains previous-night check-out');

  // 11. Flight depart 5:30 AM (early morning on Day 3 stays on Day 3)
  const sc11 = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Flight', arriveTime: '10:00 AM' }, returnLeg: { mode: 'Flight', departTime: '05:30 AM' } }));
  assertCleanClockTimes(sc11, 'Scenario 11');
  assert.equal(sc11.days[2].schedule.some((r) => r.title === 'Check-out' && r.time === '02:00 AM'), true, 'Scenario 11 keeps Check-out on Day 3');
  assert.equal(sc11.days[2].schedule.some((r) => r.title === 'Leave the hotel' && r.time === '02:30 AM'), true, 'Scenario 11 keeps Leave the hotel on Day 3');
  assert.equal(sc11.days[2].schedule.some((r) => r.title === 'Departure' && r.time === '05:30 AM'), true, 'Scenario 11 keeps Departure on Day 3');

  // 12. CreateTrip and TripOptions context give the same plan for the same trip
  const sampleTripData = {
    days: 3,
    adults: 2,
    kids: 0,
    kidAges: [],
    interests: scInterests,
    outbound: { mode: 'Bus', arriveTime: '02:00 PM', arriveDayOffset: 0 },
    return: { mode: 'Bus', departTime: '06:00 PM' },
    pickup: { ownTransport: false },
  };
  const createTripPlan = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: sampleTripData.outbound, returnLeg: sampleTripData.return, ownTransport: false, tripData: sampleTripData }));
  const tripOptionsPlan = fe.generateTripSchedule(goaForSchedule, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({
      outbound: { mode: 'Bus', arriveTime: '02:00 PM', arriveDayOffset: 0 },
      returnLeg: { mode: 'Bus', departTime: '06:00 PM' },
      ownTransport: false,
      tripData: sampleTripData,
    }));
  assert.deepEqual(createTripPlan, tripOptionsPlan, 'Scenario 12 CreateTrip and TripOptions contexts produce identical plans');

  // Optional hotelCheckOutTime test
  const goaEarlyCheckOut = {
    ...goaForSchedule,
    planner: {
      ...goaForSchedule.planner,
      schedule: { ...goaForSchedule.planner.schedule, timing: { hotelCheckOutTime: '11:00 AM' } },
    },
  };
  const scEarlyCheckOut = fe.generateTripSchedule(goaEarlyCheckOut, 3, scInterests, DEFAULT_PLANNER_RULES, undefined,
    fe.tripScheduleContext({ outbound: { mode: 'Bus', arriveTime: '02:00 PM' }, returnLeg: { mode: 'Bus', departTime: '06:00 PM' } }));
  const checkOutRow = scEarlyCheckOut.days[2].schedule.find((r) => r.title === 'Check-out');
  assert.equal(checkOutRow?.time, '11:00 AM', 'hotelCheckOutTime caps Check-out at 11:00 AM');
  assert.match(checkOutRow?.text || '', /luggage can stay with the hotel/i, 'hotelCheckOutTime text mentions luggage storage');

  console.log('Backend and frontend planner code give the same answers.');
} else {
  console.log('Frontend planner was not found next to the backend - skipped the backend/frontend planner comparison.');
}

const server = app.listen(0);
try {
  await new Promise((resolve) => server.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
} finally {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

console.log('Backend checks passed: validators, destination rules, planner rules, route imports, default data and health endpoint.');
console.log('Creating the default data in MongoDB was not run by this test; it happens when the server starts and connects to your database.');
