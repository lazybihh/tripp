import dotenv from "dotenv";
import mongoose from "mongoose";
import { generateTripSchedule, scheduleSettings, DEFAULT_PLANNER_RULES } from "../src/services/plannerService.js";
dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);
const docs = await mongoose.connection.db.collection("destinations").find({}).toArray();
const key = (p) => String(p?.id || p?.name || "");

function fits(planner, keys, days, rules, slot) {
  const places = planner.places || [];
  const selected = places.filter((p) => keys.includes(key(p)) || (p.activities || []).some((a) => keys.includes(`${key(p)}:${a.id}`)));
  const interests = [...new Set(selected.map((p) => p.interest).filter(Boolean))];
  const result = generateTripSchedule({ planner: { ...planner, schedule: { ...scheduleSettings(planner), enabled: true } } }, days, interests, rules, slot, keys);
  const scheduled = new Set((result.days || []).flatMap((d) => (d.schedule || []).map((i) => String(i.title || "").trim().toLowerCase())));
  return selected.filter((p) => scheduled.has(String(p.name || "").trim().toLowerCase()))
    .flatMap((p) => keys.filter((k) => k === key(p) || k.startsWith(`${key(p)}:`)));
}
function seed(planner, days, rules, slot, perDay) {
  const places = planner.places || [];
  const interests = planner.interests || [];
  const groups = interests.map((i) => places.filter((p) => p.interest === i.name)
    .flatMap((p) => (p.activities || []).length ? p.activities.map((a) => `${key(p)}:${a.id}`) : [key(p)]));
  const chosen = [];
  const rounds = Math.max(0, ...groups.map((g) => g.length));
  for (let r = 0; r < rounds && chosen.length < days * perDay; r += 1) {
    for (const g of groups) {
      const k = g[r];
      if (!k || chosen.length >= days * perDay) continue;
      const proposed = [...chosen, k];
      if (fits(planner, proposed, days, rules, slot).length === proposed.length) chosen.push(k);
    }
  }
  return chosen;
}

for (const raw of docs) {
  const d = raw.data || raw;
  const p = d.planner || {};
  if (!p.enabled) continue;
  const s = scheduleSettings(p);
  const slots = DEFAULT_PLANNER_RULES.timeSlots.filter((x) => x.enabled);
  const days = Math.min(3, Math.max(1, Number(p.maxDays) || 1));
  const keys = seed(p, days, DEFAULT_PLANNER_RULES, slots[0]?.id, Number(s.activitiesPerDay) || 3);
  const selected = (p.places || []).filter((pl) => keys.includes(key(pl)) || (pl.activities || []).some((a) => keys.includes(`${key(pl)}:${a.id}`)));
  console.log(`\n=== ${d.name} perDay=${s.activitiesPerDay} days=${days} previewKeys=${keys.length} places=${selected.length}`);
  console.log("  keys:", keys.join(" | "));
  const iis = [...new Set(selected.map((x) => x.interest).filter(Boolean))];
  const res = generateTripSchedule({ planner: { ...p, schedule: { ...s, enabled: true } } }, days, iis, DEFAULT_PLANNER_RULES, slots[0]?.id, keys);
  for (const day of res.days) {
    const rows = day.schedule.filter((r) => r.placeId);
    console.log(`  Day ${day.day}: ${rows.length} place(s)`, rows.map((r) => `${r.time} ${r.title}`).join(" | "));
  }
}
await mongoose.disconnect();
process.exit(0);
