import { normalizePhone } from "../phone.js";
import { hasMealConflict } from "./mealOptions.js";
import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { PROPERTY_TYPES, TRANSPORT_MODES, MAX_CUSTOM_TRIP_DAYS } from "./constants.js";
import { optionalNumber, resolvePlaceActivityKeys } from "../migratePlaces.js";
import { isPlannable, hotelMatchesStay, localDateString, parseStayStars, plannerFor, transportForPickup, transportOptions, transportOptionKey } from "./basics.js";
import { getMinDate, getMaxDate } from "./dates.js";
import { getPartyUnits, normalizeTripParty } from "./party.js";
import { capValue, tierFor, withDefaults } from "./ruleMerge.js";
import { hotelMealMenu } from "./meals.js";
import { hotelRoomTypes, selectedRoom } from "./pricing.js";
import { roomQuote, roomsForParty } from "./beds.js";
import { activityQuote } from "./tickets.js";
import { getTripCostBreakdownCore as sharedCostCore } from "./pricing.js";

export function checkTripCore(destination, trip, rules = DEFAULT_PLANNER_RULES, { requirePickupAddress = false } = {}) {
  if (!destination || destination.published === false) return { ok: false, message: "Choose a published destination." };
  if (!isPlannable(destination)) return { ok: false, message: "Trip planning is not available for this destination yet." };

  const planner = plannerFor(destination);
  const days = Number(trip?.days);
  const partyResult = normalizeTripParty(trip, rules);
  if (!partyResult.ok) return partyResult;
  const party = partyResult.party;
  const minDays = 1;
  const maxDays = MAX_CUSTOM_TRIP_DAYS;
  if (!Number.isInteger(days) || days < minDays || days > maxDays) {
    return { ok: false, message: `Choose a trip length from ${minDays} to ${maxDays} days.` };
  }
  const settings = withDefaults(rules);

  const date = String(trip?.date || "");
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || localDateString(parsedDate) !== date) {
    return { ok: false, message: "Choose a valid travel date." };
  }
  if (date < getMinDate(settings)) return { ok: false, message: `Travel date must be ${getMinDate(settings)} or later.` };
  if (date > getMaxDate(settings)) return { ok: false, message: `Travel date must be on or before ${getMaxDate(settings)}.` };

  const budget = tierFor(trip?.budget, settings);
  if (!budget) return { ok: false, message: "Choose a valid budget range." };
  const stayKnown = parseStayStars(trip?.stay) !== null || PROPERTY_TYPES.includes(trip?.stay);
  if (!stayKnown || !(planner.hotels || []).some((hotel) => hotelMatchesStay(hotel, trip.stay))) {
    return { ok: false, message: "Choose a stay type offered at this destination." };
  }
  const pickup = trip?.pickup;
  const ownTransport = Boolean(pickup?.ownTransport);
  const pickupCityId = typeof pickup?.cityId === "string" ? pickup.cityId.trim() : "";
  if (pickup && !ownTransport && pickupCityId && !settings.pickupCities.some((city) => city.id === pickupCityId)) {
    return { ok: false, message: "Choose a valid pickup city." };
  }

  const transports = transportForPickup(planner.transport || [], pickupCityId, ownTransport);
  if (!ownTransport && trip?.transport !== "Any" && !transports.some((item) =>
    TRANSPORT_MODES.includes(item.mode) &&
    (item.mode === trip?.transport || item.id === trip?.transport || item.name === trip?.transport)
  )) {
    return { ok: false, message: "Choose transport offered at this destination." };
  }

  if (trip?.interests !== undefined && !Array.isArray(trip.interests)) {
    return { ok: false, message: "Choose interests from the available list." };
  }
  const interests = Array.isArray(trip?.interests) ? trip.interests : [];
  if (new Set(interests).size !== interests.length) {
    return { ok: false, message: "Each interest can be selected only once." };
  }
  if (interests.some((name) => typeof name !== "string" ||
    !(planner.interests || []).some((item) => item.name === name))) {
    return { ok: false, message: "Choose only interests offered at this destination." };
  }
  if (trip?.activities !== undefined) {
    if (!Array.isArray(trip.activities) || trip.activities.length > 100 ||
      new Set(trip.activities).size !== trip.activities.length) {
      return { ok: false, message: "Choose activities from the available list." };
    }
    if (trip.activities.some((key) => typeof key !== "string" ||
      resolvePlaceActivityKeys(destination, [key]).length === 0)) {
      return { ok: false, message: "Choose only activities offered at this destination." };
    }
  }
  if (trip.hotel) {
    const hotel = (planner.hotels || []).find((item) =>
      item.id === trip.hotel || item.name === trip.hotel ||
      item.id === trip.hotel?.id || item.name === trip.hotel?.name
    );
    if (!hotel || !hotelMatchesStay(hotel, trip.stay)) {
      return { ok: false, message: "Choose a hotel offered for the selected stay type." };
    }
  }
  const hotel = (planner.hotels || []).find((item) => item.id === (trip.hotel?.id || trip.hotel));
  if (trip.roomTypeId && !hotelRoomTypes(hotel).some((room) => room.id === trip.roomTypeId)) {
    return { ok: false, message: "Choose a room type offered by this hotel." };
  }
  if (hotel) {
    const partyCost = getPartyUnits(trip, settings);
    const room = selectedRoom(hotel, trip, partyCost);
    const minimumRooms = room && partyCost ? roomsForParty(hotel, room, partyCost).rooms : 0;
    const requestedRooms = optionalNumber(trip.rooms) ?? minimumRooms;
    if (days > 1 && requestedRooms > 50) return { ok: false, message: "Room count cannot exceed 50." };
    if (days > 1 && (!Number.isInteger(requestedRooms) || requestedRooms < minimumRooms)) {
      return { ok: false, message: `Choose at least ${minimumRooms} room${minimumRooms === 1 ? "" : "s"} for your group.` };
    }
    if (days > 1 && room && partyCost) {
      const wantedExtraBeds = optionalNumber(trip.extraBeds);
      if (!roomQuote(hotel, room, partyCost, requestedRooms, wantedExtraBeds)) {
        return { ok: false, message: "Choose a valid number of extra beds for these rooms." };
      }
    }
    const menu = hotelMealMenu(hotel, settings);
    const foodSelections = Array.isArray(trip.foodSelections) ? trip.foodSelections : [];
    if (hasMealConflict(menu, foodSelections) || new Set(foodSelections).size !== foodSelections.length ||
      foodSelections.some((id) => !menu.some((item) => item.id === id))) {
      return { ok: false, message: "Choose food options offered by this hotel." };
    }
    const pickOne = new Map();
    for (const id of foodSelections) {
      const item = menu.find((row) => row.id === id);
      if (item?.mode !== "pick-one") continue;
      const category = String(item.category || "Other");
      pickOne.set(category, (pickOne.get(category) || 0) + 1);
      if (pickOne.get(category) > 1) return { ok: false, message: `Choose only one ${category} food option.` };
    }
  }
  const validLeg = (leg, direction, legacyKey = "") => {
    const key = leg?.transportOption || legacyKey;
    if (!key) return true;
    return transports.filter((item) => !item.direction || item.direction === "both" || item.direction === direction)
      .flatMap(transportOptions).some((option) => transportOptionKey(option) === key);
  };
  if (!validLeg(trip.outbound, "checkin", trip.transportOption)) {
    return { ok: false, message: "Choose an outbound transport option offered for check-in." };
  }
  if (!validLeg(trip.return, "checkout")) {
    return { ok: false, message: "Choose a return transport option offered for check-out." };
  }
  const findSelectedOption = (leg, direction, legacyKey = "") => {
    const key = leg?.transportOption || legacyKey;
    if (!key) return null;
    return transports.filter((item) => !item.direction || item.direction === "both" || item.direction === direction)
      .flatMap(transportOptions).find((option) => transportOptionKey(option) === key) || null;
  };
  const outboundOpt = findSelectedOption(trip.outbound, "checkin", trip.transportOption);
  const returnOpt = findSelectedOption(trip.return, "checkout");
  const needsDoorPickup = requirePickupAddress && !ownTransport && (outboundOpt?.pickupType === "door" || returnOpt?.pickupType === "door");
  if (needsDoorPickup) {
    const line = String(pickup?.address?.line || "").trim();
    const landmark = String(pickup?.address?.landmark || "").trim();
    const pincode = String(pickup?.address?.pincode || "").trim();
    const phone = String(pickup?.contactPhone || "").trim();
    if (line.length < 10 || line.length > 200) {
      return { ok: false, message: "Pickup address line must be 10 to 200 characters." };
    }
    if (landmark.length > 100) {
      return { ok: false, message: "Pickup landmark must be up to 100 characters." };
    }
    if (!/^\d{6}$/.test(pincode)) {
      return { ok: false, message: "Pickup PIN code must be 6 digits." };
    }
    if (!normalizePhone(phone)) {
      return { ok: false, message: "Enter a valid pickup contact phone number." };
    }
  }
  const partyCost = getPartyUnits(trip, settings);
  if (partyCost) {
    const activityPrice = activityQuote(destination, trip, partyCost, settings);
    if (activityPrice.message) return { ok: false, message: activityPrice.message };
  }
  if ((sharedCostCore(destination, { ...trip, ...party, days }, settings)?.total ?? Infinity) > capValue(budget)) {
    return { ok: false, message: settings.plannerMessages.overBudget };
  }
  return { ok: true };
}
