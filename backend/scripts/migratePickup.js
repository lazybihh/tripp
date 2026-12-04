// Idempotent pickup migration for existing MongoDB databases.
// Usage:
//   npm run migrate:pickup -- --dry-run
//   npm run migrate:pickup
import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Settings, { defaultSettings } from "../models/Settings.js";
import Destination, { defaultPlannerCatalogs } from "../models/Destination.js";
import { backfillDestinationPickupTransport } from "../config/defaultData.js";

const copy = (value) => structuredClone(value);

export function migrateSettingsDoc(settingsDoc) {
  const rules = settingsDoc?.plannerRules && typeof settingsDoc.plannerRules === "object"
    ? { ...settingsDoc.plannerRules }
    : {};
  let changed = false;

  if (!Array.isArray(rules.pickupCities) || rules.pickupCities.length === 0) {
    rules.pickupCities = copy(defaultSettings.plannerRules.pickupCities);
    changed = true;
  }
  if (rules.pickupEditDaysBefore === undefined || rules.pickupEditDaysBefore === null) {
    rules.pickupEditDaysBefore = defaultSettings.plannerRules.pickupEditDaysBefore;
    changed = true;
  }

  return { changed, plannerRules: rules };
}

export function migrateDestinationDoc(destData, destId) {
  const planner = destData?.planner;
  if (!planner || typeof planner !== "object" || !Array.isArray(planner.transport)) {
    return { changed: false, data: destData, itemsUpdated: 0, routesAdded: 0, itemsSkipped: 0 };
  }

  const seedTransport = defaultPlannerCatalogs[destId]?.transport || [];
  const nextData = backfillDestinationPickupTransport(destData, seedTransport);
  const before = planner.transport;
  const after = nextData.planner.transport;

  let itemsUpdated = 0;
  let itemsSkipped = 0;
  for (let i = 0; i < before.length; i += 1) {
    const prev = before[i];
    const next = after[i];
    if (!prev || typeof prev !== "object") {
      itemsSkipped += 1;
      continue;
    }
    const itemChanged =
      prev.pickupId !== next.pickupId ||
      prev.pickupType !== next.pickupType ||
      prev.pickupPoints !== next.pickupPoints ||
      prev.doorPickupFee !== next.doorPickupFee ||
      prev.active !== next.active;
    if (itemChanged) itemsUpdated += 1;
    else itemsSkipped += 1;
  }
  const routesAdded = Math.max(0, after.length - before.length);
  const changed = itemsUpdated > 0 || routesAdded > 0;
  return {
    changed,
    itemsUpdated,
    routesAdded,
    itemsSkipped,
    data: changed ? nextData : destData,
  };
}

async function runCli() {
  const dryRun = process.argv.includes("--dry-run");
  console.log(dryRun ? "[migrate:pickup] DRY RUN (no database writes)" : "[migrate:pickup] Running migration...");

  await connectDB();

  let settingsChanged = false;
  const settings = await Settings.findOne();
  if (settings) {
    const res = migrateSettingsDoc(settings);
    if (res.changed) {
      settingsChanged = true;
      console.log(`- Settings: ${dryRun ? "would add" : "added"} missing pickupCities / pickupEditDaysBefore`);
      if (!dryRun) {
        settings.plannerRules = res.plannerRules;
        settings.markModified("plannerRules");
        await settings.save();
      }
    } else {
      console.log("- Settings: already up to date (skipped)");
    }
  } else {
    console.log("- Settings: no Settings document found (startup defaultData will create it)");
  }

  let totalUpdated = 0;
  let totalAdded = 0;
  let totalSkipped = 0;

  const destinations = await Destination.find();
  for (const dest of destinations) {
    const res = migrateDestinationDoc(dest.data, dest.id);
    totalUpdated += res.itemsUpdated;
    totalAdded += res.routesAdded;
    totalSkipped += res.itemsSkipped;
    if (res.changed) {
      console.log(`- Destination "${dest.id}": ${res.itemsUpdated} items updated, ${res.routesAdded} routes added, ${res.itemsSkipped} skipped`);
      if (!dryRun) {
        dest.data = res.data;
        dest.markModified("data");
        await dest.save();
      }
    }
  }

  console.log(`\nSummary (${dryRun ? "dry-run" : "applied"}): settings updated=${settingsChanged ? 1 : 0}, items updated=${totalUpdated}, routes added=${totalAdded}, items skipped=${totalSkipped}`);
  await mongoose.disconnect();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch(async (error) => {
    console.error("[migrate:pickup] Failed:", error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
}
