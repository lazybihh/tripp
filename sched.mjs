import { normalizeGoaInventory } from "./shared/goaSeedInventory.js";
import { normalizeDefaultPlaceCatalog } from "./shared/defaultPlaceCatalog.js";
import { generateTripSchedule, DEFAULT_PLANNER_RULES } from "./src/services/plannerService.js";

const dest = normalizeDefaultPlaceCatalog(normalizeGoaInventory({ id: "goa", name: "Goa", slug: "goa", published: true }));
const p = dest.planner;
console.log("schedule:", JSON.stringify(p.schedule));
console.log("places:", p.places.map((pl) => `${pl.name} [${pl.interest}] best=${pl.bestTimeOfDay || "-"} hrs=${pl.durationHours}`).join("\n"));
for (const days of [2, 3]) {
  const res = generateTripSchedule(dest, days, [], DEFAULT_PLANNER_RULES, "morning", ["place-goa-baga", "place-goa-anjuna"]);
  console.log(`\n== ${days} days`);
  for (const d of res.days) {
    const places = d.schedule.filter((r) => r.placeId);
    console.log(`Day ${d.day}: ${places.length} places`, places.map((r) => `${r.time} ${r.title}`).join(" | "));
  }
}
