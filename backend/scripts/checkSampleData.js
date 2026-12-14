// Report on the sample data in MongoDB.
//   npm run check:samples
// Prints before/after rates by category, checks that every paid sample rate ends in zero,
// that every sample ticket has a child policy, and that each recommendation can be priced.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Destination, { defaultPlannerCatalogs } from "../models/Destination.js";
import Settings from "../models/Settings.js";
import { isMealInclusion } from "../../shared/planner/amenities.js";
import { isWholeTen, reduceSampleRate } from "../../shared/planner/sampleData.js";
import { ticketMatchesDate, datePlusDays } from "../../shared/planner/sampleDates.js";
import { transportOptions, transportOptionKey } from "../../shared/planner/basics.js";
import { getPackageEstimate } from "../../src/services/plannerService.js";
import { withDefaults } from "../../shared/planner/ruleMerge.js";

const categories = new Map();
const bump = (category, field, before, after) => {
  const key = category;
  const row = categories.get(key) || { checked: 0, lowered: 0, kept: 0, bad: 0, examples: [] };
  row.checked += 1;
  if (Number(before) > 0 && Number(after) === reduceSampleRate(before)) row.lowered += 1;
  else if (Number(before) === Number(after)) row.kept += 1;
  else row.kept += 1;
  if (Number(after) > 0 && !isWholeTen(after)) row.bad += 1;
  if (row.examples.length < 2 && Number(before) !== Number(after)) row.examples.push(`${field}: ₹${before} to ₹${after}`);
  categories.set(key, row);
};

async function run() {
  await connectDB();
  const rules = withDefaults((await Settings.findOne())?.plannerRules || {});
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = today.toISOString().slice(0, 10);
  const problems = [];
  let tickets = 0;
  let classes = 0;
  let missingChildPolicy = 0;

  for (const row of await Destination.find({ id: { $in: Object.keys(defaultPlannerCatalogs) } })) {
    const planner = row.data?.planner || {};
    const seed = defaultPlannerCatalogs[row.id] || {};
    const seedHotel = (id) => (seed.hotels || []).find((h) => h.id === id);
    const seedPlace = (id) => (seed.places || []).find((p) => p.id === id);

    for (const hotel of planner.hotels || []) {
      const sh = seedHotel(hotel.id);
      for (const room of hotel.rooms || []) {
        const sr = (sh?.rooms || []).find((r) => r.id === room.id);
        if (sr) bump("Room per night", `${hotel.name} ${room.label}`, sr.pricePerRoomPerNight, room.pricePerRoomPerNight);
      }
      if (sh) bump("Extra bed per night", hotel.name, sh.extraBedPricePerNight, hotel.extraBedPricePerNight);
      for (const [meal, diets] of Object.entries(hotel.meals || {})) {
        for (const [diet, price] of Object.entries(diets || {})) {
          const before = sh?.meals?.[meal]?.[diet];
          if (before !== undefined) bump("Meals", `${hotel.name} ${meal} ${diet}`, before, price);
        }
      }
      for (const text of hotel.inclusions || []) {
        if (isMealInclusion(text)) problems.push(`${row.id} / ${hotel.name}: meal text in inclusions: "${text}"`);
      }
    }

    for (const ticket of planner.transport || []) {
      const st = (seed.transport || []).find((t) => t.id === ticket.id);
      if (st) bump("Transport fare", `${ticket.name} adult`, st.price, ticket.price);
      if (st && st.returnPrice !== undefined) bump("Return fare", `${ticket.name} return`, st.returnPrice, ticket.returnPrice);
      if (st) bump("Pickup / transfer", `${ticket.name} door pickup`, st.doorPickupFee, ticket.doorPickupFee);
      tickets += 1;
      if (!ticket.pricing) missingChildPolicy += 1;
      for (const cls of ticket.classes || []) {
        classes += 1;
        const sc = (st?.classes || []).find((c) => c.id === cls.id);
        if (sc) bump("Ticket class", `${ticket.name} ${cls.name}`, sc.price, cls.price);
        if (!(cls.pricing || ticket.pricing)) missingChildPolicy += 1;
      }
    }

    for (const place of planner.places || []) {
      const sp = seedPlace(place.id);
      if (sp) bump("Venue entry", place.name, sp.entryCostPerPerson, place.entryCostPerPerson);
      for (const activity of place.activities || []) {
        const sa = (sp?.activities || []).find((a) => a.id === activity.id);
        if (sa) bump("Activity", `${place.name} / ${activity.name}`, sa.costPerPerson, activity.costPerPerson);
      }
    }

    const estimate = getPackageEstimate({ ...row.data, published: true, planner: { ...planner, enabled: true } }, rules);
    if (!estimate.ok) {
      problems.push(`${row.id}: recommendation cannot be priced (${estimate.issues.join(" ")})`);
    } else {
      const trip = estimate.trip;
      if (!trip.date || trip.date < todayIso) problems.push(`${row.id}: recommendation date ${trip.date || "blank"} is not in the future`);
      const options = (planner.transport || []).flatMap(transportOptions);
      const outOption = options.find((t) => transportOptionKey(t) === trip.outbound?.transportOption);
      if (!outOption) problems.push(`${row.id}: recommendation has no outbound option`);
      else if (!ticketMatchesDate(outOption, trip.date)) {
        problems.push(`${row.id}: outbound ticket does not run on ${trip.date}`);
      }
      if (trip.return?.transportOption) {
        const returnDate = datePlusDays(trip.date, Math.max(0, (trip.days || 1) - 1));
        const backOption = options.find((t) => transportOptionKey(t) === trip.return?.transportOption);
        if (backOption && !ticketMatchesDate(backOption, returnDate)) {
          problems.push(`${row.id}: return ticket does not run on ${returnDate}`);
        }
      }
    }
  }

  console.log("Sample rate changes by category (seed value compared with the saved value):\n");
  for (const [category, row] of categories) {
    console.log(`- ${category}: ${row.checked} checked, ${row.lowered} lowered, ${row.kept} kept, ${row.bad} not a multiple of ₹10`);
    for (const example of row.examples) console.log(`    ${example}`);
  }
  console.log(`\nTickets checked: ${tickets} (${classes} classes). Missing child policies: ${missingChildPolicy}.`);
  if (missingChildPolicy) problems.push(`${missingChildPolicy} ticket(s) or class(es) have no child policy`);
  if (problems.length) {
    console.log("\nProblems:");
    for (const problem of problems) console.log(`  ! ${problem}`);
  } else {
    console.log("\nNo problems found. Every recommendation is priced, in the future and has matching transport.");
  }
  await mongoose.disconnect();
  if (problems.length) process.exitCode = 1;
}

run().catch(async (error) => {
  console.error("check:samples failed:", error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
