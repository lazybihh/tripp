// Safe, targeted migration for the starter sample data. It changes only the seeded destinations.
//
// Usage:
//   npm run migrate:samples -- --dry-run   (print what would change, write nothing)
//   npm run migrate:samples                (apply)
//
// The same function runs at server startup, so a second run reports zero changes.
import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Destination from "../models/Destination.js";
import { defaultPlannerCatalogs } from "../models/Destination.js";
import { migrateSampleDestination } from "../../shared/sampleMigration.js";

const seededIds = Object.keys(defaultPlannerCatalogs);

function summarize(report) {
  const groups = new Map();
  for (const line of report) {
    const key = line.split(":")[0];
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  return [...groups.entries()].map(([key, count]) => `    ${key}: ${count}`).join("\n");
}

async function runCli() {
  const dryRun = process.argv.includes("--dry-run");
  console.log(dryRun ? "[migrate:samples] DRY RUN (no database writes)" : "[migrate:samples] Running migration...");
  await connectDB();

  const rows = await Destination.find({ id: { $in: seededIds } });
  console.log(`Found ${rows.length} seeded destination(s): ${rows.map((row) => row.id).join(", ") || "none"}`);
  let changed = 0;
  for (const row of rows) {
    const result = migrateSampleDestination(row.data, defaultPlannerCatalogs[row.id]);
    if (!result.changed) {
      console.log(`- ${row.id}: no change (already on the current sample data)`);
      continue;
    }
    changed += 1;
    console.log(`- ${row.id}: ${dryRun ? "would change" : "changed"}`);
    if (result.report.length) console.log(summarize(result.report));
    for (const line of result.report) console.log(`    ${line}`);
    if (!dryRun) {
      row.data = result.data;
      row.markModified("data");
      await row.save();
    }
  }

  console.log(`\nSummary (${dryRun ? "dry-run" : "applied"}): ${changed} of ${rows.length} destination(s) ${dryRun ? "would change" : "changed"}.`);
  await mongoose.disconnect();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch(async (error) => {
    console.error("[migrate:samples] Failed:", error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
}
