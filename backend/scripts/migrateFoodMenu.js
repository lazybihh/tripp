// One-off meal migration for existing MongoDB databases.
// Converts each hotel's old paid `foodMenu` into the new veg / non-veg price fields:
//   - an item whose name or category clearly says veg or non-veg fills that price,
//   - anything else is left blank, so the planner rule default applies.
// It never deletes the old foodMenu, so the change can be reviewed and rolled back.
//
// Usage:
//   npm run migrate:foodmenu -- --dry-run
//   npm run migrate:foodmenu
import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Settings, { defaultSettings } from "../models/Settings.js";
import Destination from "../models/Destination.js";
import { legacyFoodItemsForPlan } from "../utils/plannerRules.js";

const MEALS_COVERED = {
  "Room only": "",
  Breakfast: "Breakfast",
  "Half board": "Breakfast and dinner",
  "Full board": "Breakfast, lunch and dinner",
};

const isNonVegText = (text) => /non[\s-]?veg|chicken|mutton|fish|egg|meat|seafood|prawn/.test(text);
const isVegText = (text) => !isNonVegText(text) && /veg|vegetarian/.test(text);
const priceOf = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
};
const hasOwnPrice = (hotel, field) => priceOf(hotel?.[field]) !== undefined;

// One hotel: returns the next hotel, what it set, and every item it could not map.
export function migrateHotel(hotel) {
  const report = { pricesSet: 0, coveredSet: false, unmapped: [] };
  if (!hotel || typeof hotel !== "object" || Array.isArray(hotel)) {
    return { hotel, changed: false, ...report };
  }

  const next = { ...hotel };
  const menu = Array.isArray(hotel.foodMenu) ? hotel.foodMenu : [];
  // Only items that belong to this meal plan (Breakfast covers breakfast, etc.) are mapped.
  const pool = legacyFoodItemsForPlan(hotel);
  const textOf = (item) => `${item?.name || ""} ${item?.category || ""}`.toLowerCase();

  const vegItem = pool.find((item) => isVegText(textOf(item)));
  const nonVegItem = pool.find((item) => isNonVegText(textOf(item)));

  if (vegItem && !hasOwnPrice(hotel, "vegPricePerPersonPerDay")) {
    const price = priceOf(vegItem.pricePerPersonPerDay);
    if (price !== undefined) {
      next.vegPricePerPersonPerDay = price;
      report.pricesSet += 1;
    }
  }
  if (nonVegItem && !hasOwnPrice(hotel, "nonVegPricePerPersonPerDay")) {
    const price = priceOf(nonVegItem.pricePerPersonPerDay);
    if (price !== undefined) {
      next.nonVegPricePerPersonPerDay = price;
      report.pricesSet += 1;
    }
  }

  const plan = MEALS_COVERED[hotel.mealPlan] !== undefined ? hotel.mealPlan : "Room only";
  const hasCovered = typeof hotel.mealsCovered === "string" && hotel.mealsCovered.trim() !== "";
  if (!hasCovered && MEALS_COVERED[plan]) {
    next.mealsCovered = MEALS_COVERED[plan];
    report.coveredSet = true;
  }

  for (const item of menu) {
    const text = textOf(item);
    const inPlan = pool.includes(item);
    if (inPlan && (isVegText(text) || isNonVegText(text))) continue;
    report.unmapped.push({
      id: item?.id || "",
      name: item?.name || "",
      category: item?.category || "",
      pricePerPersonPerDay: item?.pricePerPersonPerDay,
      reason: inPlan ? "not clearly veg or non-veg" : "not part of this meal plan",
    });
  }

  return { hotel: next, changed: report.pricesSet > 0 || report.coveredSet, ...report };
}

export function migrateDestinationDoc(destData) {
  const planner = destData?.planner;
  const hotels = Array.isArray(planner?.hotels) ? planner.hotels : [];
  let pricesSet = 0;
  let coveredSet = 0;
  let changed = false;
  const unmapped = [];
  const hotelsReport = [];

  const nextHotels = hotels.map((hotel) => {
    const result = migrateHotel(hotel);
    if (result.changed) changed = true;
    pricesSet += result.pricesSet;
    coveredSet += result.coveredSet ? 1 : 0;
    if (result.unmapped.length) {
      unmapped.push({ hotel: hotel?.name || hotel?.id || "", items: result.unmapped });
      hotelsReport.push({ hotel: hotel?.name || hotel?.id || "", ...result });
    }
    return result.hotel;
  });

  return {
    changed,
    pricesSet,
    coveredSet,
    unmapped,
    hotelsReport,
    data: changed ? { ...destData, planner: { ...planner, hotels: nextHotels } } : destData,
  };
}

export function migrateSettingsDoc(settingsDoc) {
  const rules = settingsDoc?.plannerRules && typeof settingsDoc.plannerRules === "object"
    ? { ...settingsDoc.plannerRules }
    : {};
  if (rules.mealPrices && typeof rules.mealPrices === "object") {
    return { changed: false, plannerRules: rules };
  }
  return {
    changed: true,
    plannerRules: { ...rules, mealPrices: { ...defaultSettings.plannerRules.mealPrices } },
  };
}

async function runCli() {
  const dryRun = process.argv.includes("--dry-run");
  console.log(dryRun ? "[migrate:foodmenu] DRY RUN (no database writes)" : "[migrate:foodmenu] Running migration...");

  await connectDB();

  let settingsChanged = false;
  const settings = await Settings.findOne();
  if (settings) {
    const res = migrateSettingsDoc(settings);
    settingsChanged = res.changed;
    console.log(res.changed
      ? `- Settings: ${dryRun ? "would add" : "added"} default mealPrices`
      : "- Settings: mealPrices already present (skipped)");
    if (res.changed && !dryRun) {
      settings.plannerRules = res.plannerRules;
      settings.markModified("plannerRules");
      await settings.save();
    }
  } else {
    console.log("- Settings: no Settings document found (startup defaultData will create it)");
  }

  let totalPrices = 0;
  let totalCovered = 0;
  let totalUnmapped = 0;

  const destinations = await Destination.find();
  for (const dest of destinations) {
    const res = migrateDestinationDoc(dest.data);
    totalPrices += res.pricesSet;
    totalCovered += res.coveredSet;
    totalUnmapped += res.unmapped.reduce((sum, entry) => sum + entry.items.length, 0);

    if (res.changed) {
      console.log(`- Destination "${dest.id}": ${res.pricesSet} price(s) set, ${res.coveredSet} meals-covered text set`);
      if (!dryRun) {
        dest.data = res.data;
        dest.markModified("data");
        await dest.save();
      }
    }
    for (const entry of res.unmapped) {
      for (const item of entry.items) {
        console.log(`  ! ${dest.id} / ${entry.hotel || "hotel"}: could not map "${item.name || item.id}" (category: ${item.category || "none"}, ₹${item.pricePerPersonPerDay ?? 0}; ${item.reason}). Left blank, so the default price applies.`);
      }
    }
  }

  console.log(`\nSummary (${dryRun ? "dry-run" : "applied"}): settings updated=${settingsChanged ? 1 : 0}, prices set=${totalPrices}, meals covered set=${totalCovered}, unmapped items=${totalUnmapped}`);
  await mongoose.disconnect();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch(async (error) => {
    console.error("[migrate:foodmenu] Failed:", error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
}
