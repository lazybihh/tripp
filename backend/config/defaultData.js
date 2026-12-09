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
import Destination, { defaultDestinations, defaultPlannerCatalogs } from "../models/Destination.js";
import Policy, { defaultPolicies } from "../models/Policy.js";
import Settings, { defaultSettings } from "../models/Settings.js";
import { migratePlaces } from "../../shared/migratePlaces.js";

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

  console.log(created.length ? "Created default data: " + created.join(", ") : "Default data already exists - nothing to create.");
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
