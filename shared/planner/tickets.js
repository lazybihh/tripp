import { resolvePlaceActivityKeys } from "../migratePlaces.js";

export function ticketQuote(pricing, basePrice, party) {
  const rate = Math.max(0, Number(basePrice) || 0);
  if (!pricing) return { total: rate * party.totalUnits };
  const ages = party.kidAges.map(Number);
  if (ages.some((age) => age < (pricing.minAge ?? 0))) {
    return { total: 0, message: `Available from age ${pricing.minAge}` };
  }
  if (pricing.mode === "legacy") return { total: rate * party.totalUnits };
  if (pricing.mode === "unconfirmed") return { total: 0, message: "Price to be confirmed" };
  if (pricing.mode === "venue") return { total: 0, note: "Pay at the venue" };
  if (pricing.mode === "free") return { total: 0 };
  if (pricing.mode === "group") return { total: rate };
  if (pricing.mode === "same") return { total: rate * party.travellers };
  return {
    total: party.adults * rate + ages.reduce((total, age) => {
      const band = (pricing.bands || []).find(({ from, to }) => age >= from && age <= to);
      return total + (band ? band.unit === "percent" ? rate * band.amount / 100 : band.amount : rate);
    }, 0),
  };
}

export function activityQuote(destination, selection, party) {
  const keys = new Set(resolvePlaceActivityKeys(destination, selection.activities || []));
  let total = 0;
  const payAtVenue = [];
  for (const place of destination?.planner?.places || []) {
    const id = String(place.id || place.name);
    const selected = (place.activities || []).filter((activity) => keys.has(`${id}:${activity.id}`));
    const admission = !selected.some((item) => item.admission === "included") &&
      (keys.has(id) || selected.some((item) => item.admission === "separate"));
    const items = selected.map((item) => [item.name, item.pricing, item.costPerPerson]);
    if (admission) items.push([place.name, place.admissionPricing, place.entryCostPerPerson]);
    for (const [name, pricing, price] of items) {
      const quote = ticketQuote(pricing, price, party);
      if (quote.message) return { total, message: `${name}: ${quote.message}.` };
      if (quote.note) payAtVenue.push(name);
      total += quote.total;
    }
  }
  return { total, payAtVenue };
}
