// Bed model shared by the planner, the admin editor and both live pages.
// A bed type gives a number of sleeping places. Places decide whether a kid needs a bed.
// The room guest limit (`capacity`) decides how many people the room may hold.
// Beds and guests are separate checks, the same way hotel systems do it.

export const BED_TYPES = [
  { key: "double", label: "Double bed", short: "Double", sleeps: 2 },
  { key: "single", label: "Single bed", short: "Single", sleeps: 1 },
  { key: "sofa", label: "Sofa bed", short: "Sofa", sleeps: 1 },
];

export const DEFAULT_FREE_BED_AGE = 4;
export const MAX_FREE_BED_AGE = 17;
export const MAX_EXTRA_BEDS = 2;
export const MAX_BEDS_PER_TYPE = 4;

const wholeNumber = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : fallback;
};

// A room with no saved beds keeps the places its guest limit allowed before this model.
export function defaultBeds(capacity) {
  const guests = wholeNumber(capacity, 2, 4, 2);
  if (guests >= 4) return { double: 2, single: 0, sofa: 0 };
  if (guests === 3) return { double: 1, single: 1, sofa: 0 };
  return { double: 1, single: 0, sofa: 0 };
}

export function roomBeds(room) {
  const saved = room?.beds;
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return defaultBeds(room?.capacity);
  return {
    double: wholeNumber(saved.double, 0, MAX_BEDS_PER_TYPE, 0),
    single: wholeNumber(saved.single, 0, MAX_BEDS_PER_TYPE, 0),
    sofa: wholeNumber(saved.sofa, 0, MAX_BEDS_PER_TYPE, 0),
  };
}

export function bedPlaces(beds) {
  return BED_TYPES.reduce((total, type) => total + (Number(beds?.[type.key]) || 0) * type.sleeps, 0);
}

export function describeBeds(beds) {
  const parts = BED_TYPES
    .filter((type) => Number(beds?.[type.key]) > 0)
    .map((type) => `${Number(beds[type.key])} ${type.label}${Number(beds[type.key]) === 1 ? "" : "s"}`);
  return parts.length ? parts.join(" · ") : "No beds set";
}

export function freeBedAgeOf(hotel) {
  const value = hotel?.freeBedAge;
  if (value === undefined || value === null || value === "") return DEFAULT_FREE_BED_AGE;
  return wholeNumber(value, 0, MAX_FREE_BED_AGE, DEFAULT_FREE_BED_AGE);
}

export function extraBedsOf(hotel) {
  const value = hotel?.extraBedsPerRoom;
  if (value === undefined || value === null || value === "") return 0;
  return wholeNumber(value, 0, MAX_EXTRA_BEDS, 0);
}

export function extraBedPriceOf(hotel) {
  const price = Number(hotel?.extraBedPricePerNight);
  return Number.isFinite(price) && price >= 0 ? price : 0;
}

export function hotelBedPolicy(hotel) {
  return {
    freeBedAge: freeBedAgeOf(hotel),
    extraBedsPerRoom: extraBedsOf(hotel),
    extraBedPricePerNight: extraBedPriceOf(hotel),
  };
}

// Kids older than the hotel's free bed age need their own place to sleep.
function kidsNeedingBed(hotel, party) {
  const ages = Array.isArray(party?.kidAges) ? party.kidAges : [];
  const limit = freeBedAgeOf(hotel);
  return ages.filter((age) => {
    if (age === null || age === undefined || String(age).trim() === "") return true;
    const number = Number(age);
    if (!Number.isInteger(number)) return true;
    return number > limit;
  }).length;
}

function partyBedNeeds(hotel, party) {
  const adults = Math.max(0, Number(party?.adults) || 0);
  const kidsWithBed = kidsNeedingBed(hotel, party);
  return { adults, kidsWithBed, bedsNeeded: adults + kidsWithBed };
}

// The smallest room count that fits the party: bed places, guest limit and allowed extra beds.
export function roomsForParty(hotel, room, party) {
  const needs = partyBedNeeds(hotel, party);
  const perRoomGuests = wholeNumber(room?.capacity, 1, 50, 2);
  const perRoomBeds = Math.max(1, bedPlaces(roomBeds(room)));
  const extras = extraBedsOf(hotel);
  if (!needs.bedsNeeded) return { rooms: 0, perRoomBeds, perRoomGuests, ...needs };
  for (let rooms = 1; rooms <= 50; rooms += 1) {
    const shortage = Math.max(0, needs.bedsNeeded - rooms * perRoomBeds);
    const extraBeds = Math.min(shortage, rooms * extras);
    if (needs.bedsNeeded <= rooms * perRoomBeds + extraBeds &&
      needs.bedsNeeded <= rooms * perRoomGuests + extraBeds) {
      return { rooms, perRoomBeds, perRoomGuests, ...needs };
    }
  }
  return { rooms: 50, perRoomBeds, perRoomGuests, ...needs };
}

// Extra beds needed for a room count the traveller picked, capped by the hotel policy.
export function extraBedsForRooms(hotel, room, party, rooms) {
  const count = Math.max(0, Math.floor(Number(rooms) || 0));
  if (!count) return 0;
  const shortage = Math.max(0, partyBedNeeds(hotel, party).bedsNeeded - count * bedPlaces(roomBeds(room)));
  return Math.min(shortage, count * extraBedsOf(hotel));
}
