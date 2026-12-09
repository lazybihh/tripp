import dotenv from "dotenv";
import mongoose from "mongoose";
import { generateTripSchedule, DEFAULT_PLANNER_RULES } from "../src/services/plannerService.js";

dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);
const docs = await mongoose.connection.db.collection("destinations").find({}).toArray();
for (const raw of docs) { const d = raw.data || raw;
  const p = d.planner || {};
  if (!p.enabled) continue;
  const sc = p.schedule || {};
  console.log(`\n=== ${d.name} perDay=${sc.activitiesPerDay} gap=${sc.gapMinutes} start=${sc.dayStart} end=${sc.dayEnd} dur=${sc.defaultDurationHours} meals=${sc.meals?.enabled}`);
  console.log("places:", (p.places || []).map((pl) => `${pl.name}[${pl.interest}] best=${pl.bestTimeOfDay || "-"} hrs=${pl.durationHours}`).join(" ; "));
  const rp = p.recommendedPackage;
  const acts = Array.isArray(rp?.activities) && rp.activities.length ? rp.activities : null;
  const interests = acts ? [] : (rp?.interests || []);
  const res = generateTripSchedule({ id: d.id, name: d.name, slug: d.slug, published: d.published, planner: p }, 3, interests, DEFAULT_PLANNER_RULES, "morning", acts);
  for (const day of res.days) {
    const places = day.schedule.filter((r) => r.placeId);
    console.log(`  Day ${day.day}: ${places.length} places ->`, places.map((r) => `${r.time} ${r.title}`).join(" | "));
  }
}
await mongoose.disconnect();
