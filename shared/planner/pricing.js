// Shared trip pricing. The caller resolves the trip duration before quoting.
import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { optionalNumber } from "../migratePlaces.js";
import { plannerFor, transportForPickup, transportOptions, transportOptionKey, hotelMatchesStay } from "./basics.js";
import { getPartyUnits } from "./party.js";
import { bestRoomSetup, roomQuote, roomsForParty } from "./beds.js";
import { withDefaults } from "./ruleMerge.js";
import { effectiveFoodSelections, hotelMealMenu } from "./meals.js";
import { activityQuote, ticketQuote } from "./tickets.js";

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

export function selectedRoom(hotel, selection, party) {
  const rooms = hotelRoomTypes(hotel);
  return rooms.find((room) => room.id === selection?.roomTypeId) ||
    (party && bestRoomSetup(hotel, rooms, party)?.room) || rooms[0] || null;
}

export function selectedTransportLeg(destination, selection, direction, party) {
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
  const cost = (option) => {
    const price = direction === "checkout" ? option.returnPrice ?? option.price : option.price;
    const pricing = direction === "checkout" ? option.returnPricing ?? option.pricing : option.pricing;
    if (typeof party === "number") return (optionalNumber(price) ?? 0) * party;
    const quote = ticketQuote(pricing, price, party);
    return quote.message ? Infinity : quote.total;
  };
  return options.reduce((cheapest, option) => !cheapest || cost(option) < cost(cheapest) ? option : cheapest, null);
}

export function foodCostPerPerson(hotel, selection, rules, days) {
  const menu = hotelMealMenu(hotel, rules);
  if (!menu.length) return 0;
  const selected = effectiveFoodSelections(menu, selection?.foodSelections);
  return menu.reduce((total, item) => total + (selected.has(item.id) ? Math.max(0, optionalNumber(item.pricePerPersonPerDay) ?? 0) : 0), 0) * days;
}

export function getTripCostBreakdownCore(destination, selection = {}, rules = DEFAULT_PLANNER_RULES) {
  const days = selection.days;
  const party = getPartyUnits(selection, rules);
  if (!party) return null;
  const hotel = findHotel(destination, selection);
  const room = selectedRoom(hotel, selection, party);
  const outbound = selectedTransportLeg(destination, selection, "checkin", party);
  const returnLeg = selectedTransportLeg(destination, selection, "checkout", party);
  const ownTransport = Boolean(selection?.pickup?.ownTransport);
  const nights = Math.max(0, days - 1);
  const requestedRooms = optionalNumber(selection.rooms);
  const minRooms = room ? roomsForParty(hotel, room, party).rooms : 0;
  const rooms = nights === 0 ? 0 : Number.isInteger(requestedRooms) ? requestedRooms :
    (room && bestRoomSetup(hotel, [room], party)?.count) ?? minRooms;
  const wantedExtraBeds = optionalNumber(selection.extraBeds);
  const stayQuote = nights > 0 && room ? roomQuote(hotel, room, party, rooms, wantedExtraBeds) : null;
  if (!hotel || (!room && nights > 0) || (!ownTransport && (!outbound || !returnLeg)) || !Number.isFinite(days) || days < 1 ||
    party.travellers < 1 || (nights > 0 && !stayQuote)) {
    return null;
  }

  const settings = withDefaults(rules);
  const roomPrice = optionalNumber(room?.pricePerRoomPerNight);
  const outboundPrice = outbound ? optionalNumber(outbound.price) : (ownTransport ? 0 : undefined);
  const returnPrice = returnLeg ? (optionalNumber(returnLeg.returnPrice) ?? optionalNumber(returnLeg.price)) : (ownTransport ? 0 : undefined);
  if ((nights > 0 && roomPrice === undefined) || outboundPrice === undefined || returnPrice === undefined) return null;
  const legDoorFee = (leg) => (leg?.pickupType === "door" ? Math.max(0, optionalNumber(leg.doorPickupFee) ?? 0) : 0);
  const doorPickup = legDoorFee(outbound) + legDoorFee(returnLeg);
  const stay = nights === 0 ? 0 : nights * stayQuote.nightly;
  const outboundQuote = ticketQuote(outbound?.pricing, outboundPrice, party);
  const returnQuote = ticketQuote(returnLeg?.returnPricing ?? returnLeg?.pricing, returnPrice, party);
  const activityCost = activityQuote(destination, selection, party, rules);
  if (outboundQuote.message || returnQuote.message || activityCost.message) return null;
  const outboundTotal = outboundQuote.total;
  const returnTotal = returnQuote.total;
  const transportTotal = outboundTotal + returnTotal;
  const foodRate = foodCostPerPerson(hotel, selection, settings, days);
  const food = foodRate * party.totalUnits;
  const activities = activityCost.total;
  const subtotal = stay + transportTotal + doorPickup + food + activities;
  const gstPercent = settings.gstPercent ?? 0;
  // Calculate in minor units and basis points. The final total is rounded to a whole ₹10 so every
  // price the customer sees ends in 0; the GST line takes the difference.
  const rawGst = Math.round(Math.round(subtotal * 100) * Math.round(gstPercent * 100) / 1_000_000);
  const total = gstPercent > 0 ? Math.round((subtotal + rawGst) / 10) * 10 : subtotal + rawGst;
  const gstAmount = total - subtotal;
  const adultSubtotal = (party.adultUnits / party.totalUnits) * total;
  const kidSubtotal = (party.kidUnits / party.totalUnits) * total;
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
    ...(gstPercent > 0 ? { subtotal, gstPercent, gstAmount } : {}),
    total,
  };
}
