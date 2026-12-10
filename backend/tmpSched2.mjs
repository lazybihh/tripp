import dotenv from "dotenv";
import mongoose from "mongoose";
import { generateTripSchedule, DEFAULT_PLANNER_RULES } from "../src/services/plannerService.js";
dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);
const docs = await mongoose.connection.db.collection("destinations").find({}).toArray();
for (const raw of docs) {
  const d = raw.data || raw;
  const p = d.planner || {};
  if (!p.enabled) continue;
  const sc = p.schedule || {};
  console.log(`\n=== ${d.name} enabled=${sc.enabled} perDay=${sc.activitiesPerDay} gap=${sc.gapMinutes} start=${sc.dayStart} end=${sc.dayEnd} dur=${sc.defaultDurationHours}`);
  for (const days of [2, 3]) {
    const rp = p.recommendedPackage;
    const acts = Array.isArray(rp?.activities) && rp.activities.length ? rp.activities : null;
    const res = generateTripSchedule({ id: d.id, name: d.name, slug: d.slug, published: d.published, planner: p }, days, [], DEFAULT_PLANNER_RULES, "morning", acts);
    console.log(`  ${days}d:`, res.days.map((day) => `D${day.day}=${day.schedule.filter((r) => r.placeId).length}`).join(" "), "|", res.days.map((day) => day.schedule.filter((r) => r.placeId).map((r) => `${r.time}`).join(",")).join(" / "));
    const keys = res.days.flatMap((day) => day.schedule.filter((r) => r.placeId).map((r) => r.title));
    console.log("     places used:", keys.join(" ; "));
  }
}
await mongoose.disconnect();
