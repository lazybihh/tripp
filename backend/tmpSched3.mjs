import dotenv from "dotenv";
import mongoose from "mongoose";
import { generateTripSchedule, DEFAULT_PLANNER_RULES } from "../src/services/plannerService.js";
dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);
const docs = await mongoose.connection.db.collection("destinations").find({}).toArray();
const d = docs.find((x) => x.id === "kerala").data;
const p = structuredClone(d.planner);
const show = (label, planner, days = 3, acts = undefined) => {
  const res = generateTripSchedule({ id: d.id, name: d.name, slug: d.slug, published: true, planner: { ...planner, schedule: { ...(planner.schedule || {}), enabled: true } } }, days, [], DEFAULT_PLANNER_RULES, "morning", acts);
  console.log(label, "->", res.days.map((day) => `D${day.day}=${day.schedule.filter((r) => r.placeId).length} [${day.schedule.filter((r) => r.placeId).map((r) => `${r.time} ${r.title}`).join(", ")}]`).join(" | "));
};
show("all places, perDay 3", p);
show("all places, dur 1h", { ...p, schedule: { ...p.schedule, defaultDurationHours: 1 } });
const pShort = structuredClone(p);
pShort.places = pShort.places.map((pl) => ({ ...pl, durationHours: 1 }));
show("all places duration 1h each", pShort);
show("package activities", p, 2, p.recommendedPackage?.activities);
