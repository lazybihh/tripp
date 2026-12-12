// Shared trip pricing. `days` must already be resolved by the side's wrapper; place-entry
// cost behaviour is injected so the backend and frontend keep their current results.
import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { optionalNumber } from "../migratePlaces.js";
import { plannerFor, transportForPickup, transportOptions, transportOptionKey, hotelMatchesStay } from "./basics.js";
import { getPartyUnits } from "./party.js";
import { extraBedPriceOf, extraBedsForRooms, extraBedsOf, roomsForParty } from "./beds.js";
import { withDefaults } from "./ruleMerge.js";
import { effectiveFoodSelections, hotelMealMenu } from "./meals.js";

export function findHotel(destination, selection) {
  const hotels = Array.isArray(plannerFor(destination).hotels) ? plannerFor(destination).hotels : [];
  const selected = selection?.hotel;
  if (selected) {
    const hotel = hotels.find((item) =>
      item.id === selected || item.name === selected ||
      item.id === selected.id || item.name === selected.name
    );
    if (hotel) return hotel;
  }
  const byType = hotels.filter((hotel) => hotelMatchesStay(hotel, selection?.stay));
  return (byType.length ? byType : hotels).reduce((cheapest, hotel) =>
    !cheapest ||
    (optionalNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight) ?? Infinity) <
      (optionalNumber(cheapest.pricePerPersonPerDay ?? cheapest.pricePerNight) ?? Infinity)
      ? hotel
      : cheapest, null);
}

export function transportCost(mode, units) {
  return (optionalNumber(mode.price) ?? 0) * units;
}

export function hotelRoomTypes(hotel) {
  if (Array.isArray(hotel?.rooms) && hotel.rooms.length) return hotel.rooms.filter((room) => room.available !== false);
  const legacyPrice = optionalNumber(hotel?.pricePerPersonPerDay ?? hotel?.pricePerNight);
  return Number.isFinite(legacyPrice) && legacyPrice >= 0
    ? [{ id: "legacy-room", label: "Standard room", capacity: 2, pricePerRoomPerNight: legacyPrice * 2, available: true }]
    : [];
}

export function selectedRoom(hotel, selection) {
  const rooms = hotelRoomTypes(hotel);
  return rooms.find((room) => room.id === selection?.roomTypeId) || rooms[0] || null;
}

export function selectedTransportLeg(destination, selection, direction, units) {
  const raw = Array.isArray(plannerFor(destination).transport) ? plannerFor(destination).transport : [];
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const transports = transportForPickup(raw, selection?.pickup?.cityId, ownTransport)
    .filter((item) => !item.direction || item.direction === "both" || item.direction === direction);
  const requestedLeg = selection?.[direction === "checkin" ? "outbound" : "return"];
  const wanted = requestedLeg?.transportOption || (direction === "checkin" ? selection?.transportOption : "");
  if (ownTransport && !wanted && !(direction === "checkout" && (selection?.outbound?.transportOption || selection?.transportOption))) {
    return null;
  }
  const options = transports.flatMap(transportOptions);
  const exact = wanted ? options.find((option) => transportOptionKey(option) === wanted) : null;
  if (exact) return exact;
  if (direction === "checkout" && !wanted) {
    const outboundKey = selection?.outbound?.transportOption || selection?.transportOption;
    const sameAsOutbound = outboundKey ? options.find((option) => transportOptionKey(option) === outboundKey) : null;
    if (sameAsOutbound) return sameAsOutbound;
  }
  return options.reduce((cheapest, option) =>
    !cheapest || transportCost(option, units) < transportCost(cheapest, units) ? option : cheapest, null);
}

export function foodCostPerPerson(hotel, selection, rules, days) {
  const menu = hotelMealMenu(hotel, rules);
  if (!menu.length) return 0;
  const selected = effectiveFoodSelections(menu, selection?.foodSelections);
  return menu.reduce((total, item) => total + (selected.has(item.id) ? Math.max(0, optionalNumber(item.pricePerPersonPerDay) ?? 0) : 0), 0) * days;
}

export function getTripCostBreakdownCore(destination, selection = {}, rules = DEFAULT_PLANNER_RULES, activityCost) {
  const days = selection.days;
  const party = getPartyUnits(selection, rules);
  if (!party) return null;
  const hotel = findHotel(destination, selection);
  const room = selectedRoom(hotel, selection);
  const outbound = selectedTransportLeg(destination, selection, "checkin", party.totalUnits);
  const returnLeg = selectedTransportLeg(destination, selection, "checkout", party.totalUnits);
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const nights = Math.max(0, days - 1);
  const requestedRooms = optionalNumber(selection.rooms);
  const minRooms = room ? roomsForParty(hotel, room, party).rooms : 0;
  const rooms = nights === 0 ? 0 : Number.isInteger(requestedRooms) ? requestedRooms : minRooms;
  // The group minimum is always added. The traveller may add more, up to the hotel limit per room.
  const neededExtraBeds = nights === 0 || !room ? 0 : extraBedsForRooms(hotel, room, party, rooms);
  const maxExtraBeds = rooms * extraBedsOf(hotel);
  const wantedExtraBeds = optionalNumber(selection.extraBeds);
  const extraBeds = Math.min(maxExtraBeds, Math.max(neededExtraBeds, Number.isInteger(wantedExtraBeds) ? wantedExtraBeds : neededExtraBeds));
  if (!hotel || (!room && nights > 0) || (!ownTransport && (!outbound || !returnLeg)) || !Number.isFinite(days) || days < 1 ||
    party.travellers < 1 || (nights > 0 && (rooms < minRooms || rooms < 1))) {
    return null;
  }

  const settings = withDefaults(rules);
  const roomPrice = optionalNumber(room?.pricePerRoomPerNight);
  const outboundPrice = outbound ? optionalNumber(outbound.price) : (ownTransport ? 0 : undefined);
  const returnPrice = returnLeg ? (optionalNumber(returnLeg.returnPrice) ?? optionalNumber(returnLeg.price)) : (ownTransport ? 0 : undefined);
  if ((nights > 0 && roomPrice === undefined) || outboundPrice === undefined || returnPrice === undefined) return null;
  const legDoorFee = (leg) => (leg?.pickupType === "door" ? Math.max(0, optionalNumber(leg.doorPickupFee) ?? 0) : 0);
  const doorPickup = legDoorFee(outbound) + legDoorFee(returnLeg);
  const stay = nights === 0 ? 0 : rooms * nights * roomPrice + extraBeds * nights * extraBedPriceOf(hotel);
  const outboundTotal = outboundPrice * party.totalUnits;
  const returnTotal = returnPrice * party.totalUnits;
  const transportTotal = outboundTotal + returnTotal;
  const foodRate = foodCostPerPerson(hotel, selection, settings, days);
  const food = foodRate * party.totalUnits;
  const activityRate = activityCost(destination, selection, settings);
  const activities = activityRate * party.totalUnits;
  const subtotal = stay + transportTotal + doorPickup + food + activities;
  const adultSubtotal = (party.adultUnits / party.totalUnits) * subtotal;
  const kidSubtotal = (party.kidUnits / party.totalUnits) * subtotal;
  return {
    stay,
    transport: transportTotal,
    transportOutbound: outboundTotal,
    transportReturn: returnTotal,
    doorPickup,
    food,
    activities,
    rooms,
    adults: adultSubtotal,
    kids: kidSubtotal,
    adultUnits: party.adultUnits,
    kidUnits: party.kidUnits,
    total: subtotal,
  };
}
