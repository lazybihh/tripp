import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { MAX_CUSTOM_TRAVELLERS } from "./constants.js";
import { withDefaults } from "./ruleMerge.js";

export function getPartyUnits(selection = {}, rules = DEFAULT_PLANNER_RULES) {
  const settings = withDefaults(rules);
  const adults = Number(selection.adults ?? selection.travellers ?? 1);
  const kids = Number(selection.kids ?? 0);
  const kidAges = Array.isArray(selection.kidAges) ? selection.kidAges : [];
  if (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(kids) || kids < 0 ||
    kidAges.length !== kids) return null;
  const kidUnits = kidAges.reduce((sum, age) => {
    const band = settings.kidAgeBands.find((item) =>
      age !== null && age !== undefined &&
      !(typeof age === "string" && !age.trim()) &&
      Number.isInteger(Number(age)) &&
      Number(age) >= item.minAge &&
      Number(age) <= item.maxAge
    );
    return sum + (band ? Number(band.factor) : NaN);
  }, 0);
  if (!Number.isFinite(kidUnits)) return null;
  return {
    adults, kids, kidAges,
    travellers: adults + kids,
    adultUnits: adults,
    kidUnits,
    totalUnits: adults + kidUnits,
    countedGuests: adults + kidAges.reduce((count, age) => {
      const band = settings.kidAgeBands.find((item) => Number(age) >= item.minAge && Number(age) <= item.maxAge);
      return count + (band && Number(band.factor) > 0 ? 1 : 0);
    }, 0),
  };
}

export function normalizeTripParty(trip = {}, rules = DEFAULT_PLANNER_RULES, {
  allowIncompleteAges = false,
  requireTime = false,
} = {}) {
  void requireTime;
  const settings = withDefaults(rules);
  const legacyParty = trip.adults === undefined && trip.kids === undefined &&
    trip.kidAges === undefined;
  const adults = Number(trip.adults ?? trip.travellers ?? 1);
  const kids = Number(trip.kids ?? 0);
  const kidAges = Array.isArray(trip.kidAges) ? trip.kidAges : [];
  const defaultName = kids > 0 ? "Family" : adults === 1 ? "Solo" : adults === 2 ? "Couple" : "Family";
  const defaultType = settings.travelTypes.find((item) =>
    item.name.toLowerCase() === defaultName.toLowerCase() && (!kids || item.allowsKids)
  ) || settings.travelTypes.find((item) => !kids || item.allowsKids);
  const travelType = trip.travelType || defaultType?.name ||
    settings.travelTypes[0]?.name;
  const type = settings.travelTypes.find((item) => item.name === travelType);
  if (!type) return { ok: false, message: "Choose a supported travel type." };
  if (!Number.isInteger(adults) || adults < 1 || adults > MAX_CUSTOM_TRAVELLERS) {
    return { ok: false, message: `Choose between 1 and ${MAX_CUSTOM_TRAVELLERS} adults.` };
  }
  if (!Number.isInteger(kids) || kids < 0 || kids > MAX_CUSTOM_TRAVELLERS) {
    return { ok: false, message: `A trip can have at most ${MAX_CUSTOM_TRAVELLERS} kids.` };
  }
  if (kids > 0 && !type.allowsKids) {
    return { ok: false, message: settings.plannerMessages.kidsType };
  }
  if (kidAges.length > kids || (!allowIncompleteAges && kidAges.length !== kids)) {
    return { ok: false, message: "Choose an age for every kid." };
  }
  if (kidAges.some((age) => !settings.kidAgeBands.some((band) =>
    age !== null && age !== undefined &&
    !(typeof age === "string" && !age.trim()) &&
    Number.isInteger(Number(age)) && Number(age) >= band.minAge && Number(age) <= band.maxAge
  ) && !(allowIncompleteAges &&
    (age === null || age === undefined || (typeof age === "string" && !age.trim()))))) {
    return { ok: false, message: "Choose an age within the configured kid age bands." };
  }
  const travellers = adults + kids;
  if (!legacyParty && trip.travellers !== undefined && Number(trip.travellers) !== travellers) {
    return { ok: false, message: "Traveller count must equal adults plus kids." };
  }
  const firstSlot = settings.timeSlots.find((slot) => slot.enabled);
  const timeOfDay = firstSlot?.id || "";
  return {
    ok: true,
    party: { adults, kids, kidAges, travellers, travelType, timeOfDay },
  };
}
