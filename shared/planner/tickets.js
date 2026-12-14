import { resolvePlaceActivityKeys } from "../migratePlaces.js";
import { withDefaults } from "./ruleMerge.js";

export function hasEntryTicket(place) {
  return place.admissionPricing?.mode !== "free" &&
    Boolean(place.admissionPricing || Number(place.entryCostPerPerson) > 0);
}

export function togglePlaceChoice(keys, place, key) {
  if (keys.includes(key)) return keys.filter(item => item !== key);
  const id = String(place.id || place.name);
  if (hasEntryTicket(place)) return [...keys, key];
  if (key === id) return [...keys.filter(item => !item.startsWith(id + ":")), id];
  return keys.includes(id) ? keys : [...keys, key];
}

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

// Indexes match checkout order, adults first and then children.
export function activityRoster(party, pricing, chosen) {
  return Array.from({ length: party.adults + party.kidAges.length }, (_, index) => {
    const child = index - party.adults;
    const age = child < 0 ? null : Number(party.kidAges[child]);
    const eligible = child < 0 || age >= (pricing?.minAge ?? 0);
    const label = child < 0 ? `Adult ${index + 1}` : `Child ${child + 1} (age ${age})`;
    return { index, label, age, eligible, selected: eligible && (chosen === undefined || (Array.isArray(chosen) && chosen.includes(index))) };
  });
}

export function needsAdmission(entrySelected, selected) {
  return !selected.some(item => item.admission === "included") &&
    (entrySelected || selected.some(item => item.admission === "separate"));
}

// Keep legacy ticket ages readable. Age zero is an explicit admin choice.
export function activityMinAge(activity) {
  return Number(activity?.minAge ?? activity?.pricing?.minAge ?? 0);
}

export function activityPricing(activity) {
  const minAge = activityMinAge(activity);
  if (!activity?.pricing && !minAge) return undefined;
  return { mode: Number(activity.costPerPerson) > 0 ? "legacy" : "free", ...activity.pricing, minAge };
}

export function activityQuote(destination, selection, party, rules) {
  const keys = new Set(resolvePlaceActivityKeys(destination, selection.activities || []));
  const choices = selection.activityParticipants;
  const participants = {};
  const invalid = { total: 0, message: "Review the participants for each activity." };
  if (choices !== undefined && (!choices || typeof choices !== "object" || Array.isArray(choices))) return invalid;
  let total = 0;
  const payAtVenue = [];
  for (const place of destination?.planner?.places || []) {
    const id = String(place.id || place.name);
    const selected = (place.activities || []).filter((activity) => keys.has(`${id}:${activity.id}`));
    const admission = needsAdmission(keys.has(id), selected);
    const items = selected.map((item) => [item.name, activityPricing(item), item.costPerPerson, id + ":" + item.id]);
    if (admission) items.push([place.name, place.admissionPricing, place.entryCostPerPerson]);
    for (const [name, pricing, price, key] of items) {
      let attending = party;
      if (key) {
        const chosen = choices?.[key];
        if (chosen !== undefined && !Array.isArray(chosen)) {
          return { total, message: `${name}: choose eligible travellers only.` };
        }
        // A saved pick that no longer fits (the child's age changed) is dropped here, not treated as an error.
        const roster = activityRoster(party, pricing, chosen);
        let picked = roster.filter(person => person.selected);
        // An old pick may have held only the child. Keep the eligible adults instead of blocking the activity.
        if (!picked.length && chosen?.some((index) => roster[index] && !roster[index].eligible)) {
          picked = roster.filter(person => person.eligible);
        }
        if (!picked.length) {
          const minAge = Number(pricing?.minAge) || 0;
          return { total, message: minAge > 0
            ? `${name}: no traveller meets the minimum age of ${minAge}.`
            : `${name}: choose at least one traveller.` };
        }
        participants[key] = picked.map(person => person.index);
        if (picked.length !== party.adults + party.kidAges.length) {
          const kidAges = picked.filter(person => person.age !== null).map(person => person.age);
          const adults = picked.length - kidAges.length;
          const bands = withDefaults(rules).kidAgeBands;
          const totalUnits = kidAges.reduce((sum, age) => sum + Number(bands.find(b => age >= b.minAge && age <= b.maxAge)?.factor ?? 1), adults);
          attending = { adults, kidAges, travellers: picked.length, totalUnits };
        }
      }
      const quote = ticketQuote(pricing, price, attending);
      if (quote.message) return { total, message: `${name}: ${quote.message}.` };
      if (quote.note) payAtVenue.push(name);
      total += quote.total;
    }
  }
  if (choices && Object.keys(choices).some(key => !Object.hasOwn(participants, key))) return invalid;
  return { total, payAtVenue, participants };
}
