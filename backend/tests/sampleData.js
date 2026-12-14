// Checks for the starter sample data: rate policy, saved child fares, complete recommendations.
import assert from "node:assert/strict";
import { recommendations } from "../../shared/planner/recommendations.js";
import { ticketQuote } from "../../shared/planner/tickets.js";
import { mealOptions } from "../../shared/planner/mealOptions.js";
import { isMealInclusion } from "../../shared/planner/amenities.js";
import { defaultPlannerCatalogs } from "../models/Destination.js";
import {
  SAMPLE_RATES_VERSION, reduceSampleRate, isWholeTen, sampleTicketPricing, scaleSampleDestination,
} from "../../shared/planner/sampleData.js";

const money = (value) => `₹${value}`;

// ---- rate policy ----
assert.equal(reduceSampleRate(800), 560, "₹800 must become ₹560");
assert.equal(reduceSampleRate(790), 550, "₹790 must become ₹550");
assert.equal(reduceSampleRate(0), 0, "free stays free");
assert.equal(reduceSampleRate(""), "", "a blank rate stays blank");
assert.equal(reduceSampleRate(10), 10, "₹10 is kept for review");
assert.equal(reduceSampleRate(5), 5, "a rate below ₹10 is not raised");
assert.ok(isWholeTen(reduceSampleRate(1234)));
assert.equal(sampleTicketPricing(550).bands[1].amount, 270, "a child fare is 50% rounded down to ₹10");

// ---- acceptance example: ₹2,870 round trip ----
const outbound = { mode: "age", bands: sampleTicketPricing(550).bands };
const inbound = { mode: "age", bands: sampleTicketPricing(600).bands };
const party = { adults: 2, kidAges: [8], travellers: 3 };
const going = ticketQuote(outbound, 550, party).total;
const back = ticketQuote(inbound, 600, party).total;
assert.equal(going, 1370, "₹550 adult + ₹270 child for two adults and a child");
assert.equal(back, 1500, "₹600 adult + ₹300 child for two adults and a child");
assert.equal(going + back, 2870, "the round trip must be ₹2,870");
assert.equal(ticketQuote({ mode: "group" }, 1200, party).total, 1200, "a flat cab fare is charged once");
assert.equal(ticketQuote({ mode: "age", bands: sampleTicketPricing(550).bands }, 550, { adults: 2, kidAges: [3], travellers: 3 }).total, 1100,
  "an infant under 5 travels free");

// ---- every seeded destination: rates, child policies, meals and recommendations ----
const seen = { rates: 0, tickets: 0, classes: 0, missingPricing: [], notTen: [], mealInInclusions: [], mealIssues: [] };
const future = new Date();
future.setHours(0, 0, 0, 0);
const today = future.toISOString().slice(0, 10);

for (const [id, seed] of Object.entries(defaultPlannerCatalogs)) {
  const plannerSeed = structuredClone(seed);
  const scaled = scaleSampleDestination({ id, planner: plannerSeed }, { planner: plannerSeed }).destination;
  assert.equal(scaled.planner.sampleRatesVersion, SAMPLE_RATES_VERSION, `${id} must carry the sample rate version`);

  const rate = (value, label) => {
    if (value === "" || value === null || value === undefined) return;
    const price = Number(value);
    if (!Number.isFinite(price) || price <= 0) return;
    seen.rates += 1;
    if (!isWholeTen(price)) seen.notTen.push(`${id}: ${label} = ${money(price)}`);
  };
  for (const hotel of scaled.planner.hotels || []) {
    rate(hotel.pricePerPersonPerDay, `${hotel.name} per person`);
    rate(hotel.pricePerNight, `${hotel.name} per night`);
    rate(hotel.extraBedPricePerNight, `${hotel.name} extra bed`);
    for (const room of hotel.rooms || []) rate(room.pricePerRoomPerNight, `${hotel.name}/${room.label}`);
    for (const [meal, diets] of Object.entries(hotel.meals || {})) {
      for (const [diet, price] of Object.entries(diets || {})) rate(price, `${hotel.name} ${meal} ${diet}`);
    }
    for (const text of hotel.inclusions || []) {
      if (isMealInclusion(text)) seen.mealInInclusions.push(`${id}: ${hotel.name}: "${text}"`);
    }
  }

  const checkPricing = (row, label) => {
    seen.tickets += 1;
    if (!row.pricing) { seen.missingPricing.push(`${id}: ${label}`); return; }
    if (row.pricing.mode !== "age") return;
    const bands = row.pricing.bands || [];
    for (let age = 0; age <= 17; age += 1) {
      const band = bands.find((item) => age >= item.from && age <= item.to);
      if (!band) { seen.missingPricing.push(`${id}: ${label} age ${age}`); return; }
      if (band.amount > 0) rate(band.amount, `${label} age ${age}`);
    }
  };
  for (const ticket of scaled.planner.transport || []) {
    rate(ticket.price, `${ticket.name} adult`);
    rate(ticket.returnPrice, `${ticket.name} return`);
    checkPricing(ticket, ticket.name || ticket.id);
    for (const cls of ticket.classes || []) {
      seen.classes += 1;
      rate(cls.price, `${ticket.name}/${cls.name}`);
      checkPricing({ ...cls, pricing: cls.pricing ?? ticket.pricing }, `${ticket.name}/${cls.name}`);
    }
  }
  for (const place of scaled.planner.places || []) {
    rate(place.entryCostPerPerson, `${place.name} entry`);
    for (const activity of place.activities || []) rate(activity.costPerPerson, `${place.name}/${activity.name}`);
  }

  for (const item of recommendations(scaled.planner)) {
    const hotel = (scaled.planner.hotels || []).find((row) => row.id === item.hotelId);
    if (!hotel) continue;
    const menu = mealOptions(hotel);
    if (!menu.length) continue;
    const chosen = Array.isArray(item.foodSelections) ? item.foodSelections : [];
    if (!chosen.length) seen.mealIssues.push(`${id}: ${hotel.name}: no meals in the recommendation`);
    const allowed = new Set(menu.map((row) => row.id));
    if (chosen.some((mealId) => !allowed.has(mealId))) seen.mealIssues.push(`${id}: ${hotel.name}: meal not offered`);
    if (item.date && item.date < today) seen.mealIssues.push(`${id}: recommendation date ${item.date} is in the past`);
  }
}

assert.equal(seen.missingPricing.length, 0, `every sample ticket needs a child policy:\n${seen.missingPricing.join("\n")}`);
assert.equal(seen.notTen.length, 0, `sample rates must end in zero:\n${seen.notTen.slice(0, 20).join("\n")}`);
assert.equal(seen.mealInInclusions.length, 0, `meal text must stay out of inclusions:\n${seen.mealInInclusions.join("\n")}`);
assert.equal(seen.mealIssues.length, 0, `sample recommendations need valid meals:\n${seen.mealIssues.slice(0, 10).join("\n")}`);

console.log(`Sample data passed: ${seen.rates} rates, ${seen.tickets} tickets, ${seen.classes} classes, 0 missing child policies.`);
