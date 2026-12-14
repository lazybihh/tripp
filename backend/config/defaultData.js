import { withMealOptions } from "../../shared/planner/meals.js";
// Creates the starting (default) data the first time the backend runs against an EMPTY database.
// server.js calls createDefaultData() right after MongoDB connects.
//
// The rule is simple and the same everywhere: if the data already exists, do nothing.
//   - page content: one record per page, created only if that page has no record yet
//   - destinations: created only if the destinations collection is completely empty
//     (so a destination you deleted in the admin does not come back when the server restarts)
//   - settings: created only if there is no settings record yet
// Nothing here ever updates or overwrites an existing record, so admin edits are always safe.
import HomeContent, { defaultHomeContent } from "../models/HomeContent.js";
import ExploreContent, { defaultExploreContent, defaultExploreCategories } from "../models/ExploreContent.js";
import DestinationsPageContent, { defaultDestinationsPageContent } from "../models/DestinationsPageContent.js";
import AboutContent, { defaultAboutContent } from "../models/AboutContent.js";
import FaqContent, { defaultFaqContent } from "../models/FaqContent.js";
import GuidesContent, { defaultGuidesContent } from "../models/GuidesContent.js";
import ContactContent, { defaultContactContent } from "../models/ContactContent.js";
import WishlistContent, { defaultWishlistContent } from "../models/WishlistContent.js";
import TripFormContent, { defaultTripFormContent } from "../models/TripFormContent.js";
import Destination, { defaultDestinations, defaultPlannerCatalogs, withStarterRecommendations } from "../models/Destination.js";
import Policy, { defaultPolicies } from "../models/Policy.js";
import Settings, { defaultSettings } from "../models/Settings.js";
import { migratePlaces } from "../../shared/migratePlaces.js";
import { PLACE_CATALOG_VERSION, starterPlacesFor } from "../../shared/defaultPlaceCatalog.js";
import { GOA_INVENTORY_VERSION, backfillHotelBedSamples, starterTicketPricing } from "../../shared/goaSeedInventory.js";
import { migrateSampleDestination } from "../../shared/sampleMigration.js";

// A fresh copy, so the default objects in the model files are never changed by accident.
const copy = (value) => structuredClone(value);

// [model, its default content] for every editable page
const pages = [
  [HomeContent, defaultHomeContent],
  [ExploreContent, defaultExploreContent],
  [DestinationsPageContent, defaultDestinationsPageContent],
  [AboutContent, defaultAboutContent],
  [FaqContent, defaultFaqContent],
  [GuidesContent, defaultGuidesContent],
  [ContactContent, defaultContactContent],
  [WishlistContent, defaultWishlistContent],
  [TripFormContent, defaultTripFormContent],
];

export async function createDefaultData() {
  const created = [];

  // ---- page content ----
  for (const [Model, defaultContent] of pages) {
    if (await Model.exists({})) continue; // already there: leave it alone
    const record = { content: copy(defaultContent), saved: copy(defaultContent), original: copy(defaultContent) };
    if (Model === ExploreContent) record.categories = copy(defaultExploreCategories);
    await Model.create(record);
    created.push(Model.modelName);
  }

  // ---- Home page: bring an existing record up to date ----
  // The "Stay Highlights" hotel list was removed (hotels now come from each destination's Stays page)
  // and the "See all stays" popup got editable texts. Existing databases are never re-seeded,
  // so add the missing keys (admin edits are kept) and drop the old list.
  const home = await HomeContent.findOne();
  if (home) {
    let changed = false;
    for (const part of ["content", "saved", "original"]) {
      const data = { ...(home[part] || {}) };
      if ("home.stays.stays" in data) { delete data["home.stays.stays"]; changed = true; }
      for (const [key, value] of Object.entries(defaultHomeContent)) {
        if (key.startsWith("home.stays.") && !(key in data)) { data[key] = copy(value); changed = true; }
      }
      home[part] = data;
      home.markModified(part);
    }
    if (changed) {
      await home.save();
      created.push("Home (Stay Highlights update)");
    }
  }

  // ---- policies ----
  for (const item of defaultPolicies) {
    if (await Policy.exists({ slug: item.slug })) continue;
    await Policy.create(copy(item));
    created.push(`Policy:${item.slug}`);
  }

  // ---- destinations (each one gets its planner options inside data.planner) ----
  if (!(await Destination.exists({}))) {
    const rows = defaultDestinations.map((source, position) => {
      const item = migratePlaces(source);
      const slug = item.slug || item.id;
      const planner = item.planner || defaultPlannerCatalogs[item.id] || defaultPlannerCatalogs[slug];
      return {
        id: item.id,
        slug,
        published: item.published !== false,
        position,
        data: copy({ ...item, slug, ...(planner ? { planner } : {}) }),
      };
    });
    await Destination.insertMany(rows);
    created.push("Destination (" + rows.length + ")");
  }

  // ---- settings ----
  if (!(await Settings.exists({}))) {
    await Settings.create(copy(defaultSettings));
    created.push("Settings");
  } else {
    const existingSettings = await Settings.findOne();
    if (existingSettings && (!Array.isArray(existingSettings.plannerRules?.pickupCities) || !existingSettings.plannerRules.pickupCities.length)) {
      existingSettings.plannerRules = {
        ...(existingSettings.plannerRules || {}),
        pickupCities: copy(defaultSettings.plannerRules.pickupCities),
        pickupEditDaysBefore: existingSettings.plannerRules?.pickupEditDaysBefore ?? defaultSettings.plannerRules.pickupEditDaysBefore,
      };
      existingSettings.markModified("plannerRules");
      await existingSettings.save();
      created.push("Settings (pickupCities backfill)");
    }
  }

  // ---- backfill pickup fields on already-seeded destinations ----
  const seededRows = await Destination.find({ id: { $in: Object.keys(defaultPlannerCatalogs) } });
  let backfilledDestinations = 0;
  for (const row of seededRows) {
    const seedTransport = defaultPlannerCatalogs[row.id]?.transport;
    const currentTransport = row.data?.planner?.transport;
    if (!Array.isArray(seedTransport) || !Array.isArray(currentTransport)) continue;
    const alreadyHasPickup = currentTransport.some((item) => item && ("pickupId" in item || "pickupType" in item));
    if (alreadyHasPickup) continue;

    const updated = backfillDestinationPickupTransport(row.data, seedTransport);
    row.data = updated;
    row.markModified("data");
    await row.save();
    backfilledDestinations += 1;
  }
  if (backfilledDestinations > 0) {
    created.push(`Destination pickup backfill (${backfilledDestinations})`);
  }

  // ---- backfill sample ticket run dates onto already-seeded destinations ----
  // A saved route that already has dates or weekdays keeps them. Only blank routes get the sample dates.
  const datedRows = await Destination.find({ id: { $in: Object.keys(defaultPlannerCatalogs) } });
  let datedDestinations = 0;
  for (const row of datedRows) {
    const seedTransport = defaultPlannerCatalogs[row.id]?.transport;
    if (!Array.isArray(seedTransport)) continue;
    const updated = backfillTransportRunDates(row.data, seedTransport);
    if (updated === row.data) continue;
    row.data = updated;
    row.markModified("data");
    await row.save();
    datedDestinations += 1;
  }
  if (datedDestinations > 0) {
    created.push(`Destination sample ticket dates (${datedDestinations})`);
  }

  // ---- backfill beds and the family bed policy onto already-seeded hotels ----
  // Blank bed fields get the sample values; the auto-made legacy room is replaced. Admin edits are kept.
  const bedRows = await Destination.find({ id: { $in: Object.keys(defaultPlannerCatalogs) } });
  let bedDestinations = 0;
  for (const row of bedRows) {
    const updated = withStarterRecommendations(backfillStarterPricing(backfillHotelBedSamples(row.data), defaultPlannerCatalogs[row.id]));
    if (updated === row.data) continue;
    row.data = updated;
    row.markModified("data");
    await row.save();
    bedDestinations += 1;
  }
  if (bedDestinations > 0) {
    created.push(`Destination hotel beds (${bedDestinations})`);
  }

  const mealRules = (await Settings.findOne())?.plannerRules;
  for (const row of await Destination.find({})) {
    const hotels = row.data?.planner?.hotels;
    if (!hotels?.some(hotel => hotel.meals === undefined)) continue;
    row.data.planner.hotels = hotels.map(hotel => withMealOptions(hotel, mealRules));
    row.markModified("data");
    await row.save();
  }

  // ---- starter sample data: rates, meal text, ticket dates and Goa activities ----
  // Runs once per seeded destination (a version stamp is written). Admin edits are kept.
  let sampleDestinations = 0;
  for (const row of await Destination.find({ id: { $in: Object.keys(defaultPlannerCatalogs) } })) {
    const result = migrateSampleDestination(row.data, defaultPlannerCatalogs[row.id]);
    if (!result.changed) continue;
    row.data = result.data;
    row.markModified("data");
    await row.save();
    sampleDestinations += 1;
  }
  if (sampleDestinations > 0) {
    created.push(`Destination sample data (${sampleDestinations})`);
  }

  // ---- one-time flag for destinations whose places an admin already saved ----
  const flaggedDestinations = await flagAdminEditedPlaces();
  if (flaggedDestinations > 0) {
    created.push(`Destination admin edit flag (${flaggedDestinations})`);
  }

  console.log(created.length ? "Created default data: " + created.join(", ") : "Default data already exists - nothing to create.");
}

// Older startup versions marked some starter records as admin-edited. Match seed IDs and prices
// before filling new pricing fields, so edits, new inventory and explicit policies keep precedence.
export function backfillStarterPricing(destination, seed) {
  const planner = destination?.planner;
  if (!planner || !seed) return destination;
  let changed = false;
  const fill = (row, sample, key, priceKey) => {
    if (!sample || row[key] || Number(row[priceKey]) !== Number(sample[priceKey])) return row;
    changed = true;
    return { ...row, [key]: starterTicketPricing(row[priceKey]) };
  };
  const places = (planner.places || []).map((place) => {
    const sample = (seed.places || []).find((row) => row.id === place.id);
    if (!sample) return place;
    return {
      ...fill(place, sample, "admissionPricing", "entryCostPerPerson"),
      activities: (place.activities || []).map((activity) =>
        fill(activity, sample.activities?.find((item) => item.id === activity.id), "pricing", "costPerPerson")),
    };
  });
  const transport = (planner.transport || []).map((item) =>
    fill(item, seed.transport?.find((row) => row.id === item.id), "pricing", "price"));
  return changed ? { ...destination, planner: { ...planner, places, transport } } : destination;
}

// True when a saved destination already holds places that the starter lists must never replace, so the
// flag has to be added. A destination the admin created always counts. A seeded destination counts when
// the current starter version is stamped: its places can no longer be told apart from an admin edit,
// so they are kept. An old record without that stamp is still upgraded once by the normalizer.
export function needsPlacesEditedByAdminFlag(destination) {
  const planner = destination?.planner;
  if (!planner || typeof planner !== "object" || Array.isArray(planner)) return false;
  if (planner.placesEditedByAdmin === true) return false;
  const places = Array.isArray(planner.places) ? planner.places : [];
  if (!places.length) return false;
  if (!starterPlacesFor(destination?.id)) return true; // the admin created this destination
  return planner.placeCatalogVersion === PLACE_CATALOG_VERSION ||
    planner.goaInventoryVersion === GOA_INVENTORY_VERSION;
}

// One-time startup migration. It only adds the flag; the stored places are kept exactly as they are.
export async function flagAdminEditedPlaces() {
  const rows = await Destination.find();
  let flagged = 0;
  for (const row of rows) {
    const data = row.data || {};
    if (!needsPlacesEditedByAdminFlag(data)) continue;
    row.data = { ...data, planner: { ...data.planner, placesEditedByAdmin: true } };
    row.markModified("data");
    await row.save();
    flagged += 1;
  }
  return flagged;
}

// Adds the sample run dates (daysOfWeek / availableDates) to routes that have none yet.
// Returns the same object when nothing changed, so the caller can skip the save.
export function backfillTransportRunDates(data, seedTransport = []) {
  const current = Array.isArray(data?.planner?.transport) ? data.planner.transport : [];
  const seedById = new Map(seedTransport.map((item) => [item.id, item]));
  let changed = false;
  const merged = current.map((item) => {
    if (!item || typeof item !== "object") return item;
    const seed = seedById.get(item.id);
    if (!seed) return item;
    const hasDays = Array.isArray(item.daysOfWeek) && item.daysOfWeek.length > 0;
    const hasDates = Array.isArray(item.availableDates) && item.availableDates.length > 0;
    if (hasDays || hasDates) return item;
    const days = Array.isArray(seed.daysOfWeek) && seed.daysOfWeek.length ? [...seed.daysOfWeek] : null;
    const dates = Array.isArray(seed.availableDates) && seed.availableDates.length ? [...seed.availableDates] : null;
    if (!days && !dates) return item;
    changed = true;
    return { ...item, ...(days ? { daysOfWeek: days } : {}), ...(dates ? { availableDates: dates } : {}) };
  });
  if (!changed) return data;
  return { ...data, planner: { ...data.planner, transport: merged } };
}

export function backfillDestinationPickupTransport(data, seedTransport = []) {
  const current = Array.isArray(data?.planner?.transport) ? data.planner.transport : [];
  const seedById = new Map(seedTransport.map((item) => [item.id, item]));
  const existingIds = new Set();
  const merged = current.map((item) => {
    if (!item || typeof item !== "object") return item;
    existingIds.add(item.id);
    const seed = seedById.get(item.id);
    return {
      ...item,
      pickupId: item.pickupId !== undefined ? item.pickupId : (seed?.pickupId ?? ""),
      pickupType: item.pickupType !== undefined ? item.pickupType : (seed?.pickupType ?? "none"),
      pickupPoints: item.pickupPoints !== undefined ? item.pickupPoints : (Array.isArray(seed?.pickupPoints) ? copy(seed.pickupPoints) : []),
      doorPickupFee: item.doorPickupFee !== undefined ? item.doorPickupFee : (seed?.doorPickupFee ?? 0),
      active: item.active !== undefined ? item.active : (seed?.active ?? true),
    };
  });
  for (const seed of seedTransport) {
    if (!existingIds.has(seed.id)) {
      merged.push(copy(seed));
      existingIds.add(seed.id);
    }
  }
  return {
    ...data,
    planner: {
      ...data.planner,
      transport: merged,
    },
  };
}
