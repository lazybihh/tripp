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

export function extraBedsOf(hotel, room) {
  const value = room?.extraBedsPerRoom ?? hotel?.extraBedsPerRoom;
  if (value === undefined || value === null || value === "") return 0;
  return wholeNumber(value, 0, MAX_EXTRA_BEDS, 0);
}

export function extraBedPriceOf(hotel, room) {
  const price = Number(room?.extraBedPricePerNight ?? hotel?.extraBedPricePerNight);
  return Number.isFinite(price) && price >= 0 ? price : 0;
}

export function hotelBedPolicy(hotel, room) {
  return {
    freeBedAge: freeBedAgeOf(hotel),
    extraBedsPerRoom: extraBedsOf(hotel, room),
    extraBedPricePerNight: extraBedPriceOf(hotel, room),
    childExtraBedPricePerNight: room?.childExtraBedPricePerNight ?? hotel?.childExtraBedPricePerNight,
  };
}

export function roomGuestLimit(hotel, room) {
  const capacity = wholeNumber(room?.capacity, 1, 50, 2);
  return wholeNumber(room?.maxGuests, 1, 50, capacity + extraBedsOf(hotel, room));
}

export function roomQuote(hotel, room, party, rooms, requestedExtras) {
  const adults = Math.max(0, Number(party?.adults) || 0);
  const ages = Array.isArray(party?.kidAges) ? party.kidAges : [];
  const guestLimit = roomGuestLimit(hotel, room);
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 50 || adults + ages.length > rooms * guestLimit) return null;
  const baseBeds = Math.min(guestLimit, bedPlaces(roomBeds(room)));
  if (baseBeds < 1) return null;
  const perRoomExtras = Math.min(guestLimit - baseBeds, extraBedsOf(hotel, room));
  const maxExtras = rooms * perRoomExtras;
  const sharingRooms = Math.min(rooms, adults);
  const shareLimit = wholeNumber(hotel?.sharingChildrenPerRoom, 0, 4, 1);
  const shareable = ages.filter((age) => age !== null && age !== undefined &&
    String(age).trim() && Number.isInteger(Number(age)) && Number(age) <= freeBedAgeOf(hotel)).length;
  const shared = Math.min(shareable, sharingRooms * Math.min(shareLimit, guestLimit - 1));
  const kidsWithBed = ages.length - shared;
  const bedsNeeded = adults + kidsWithBed;
  // Sharing first uses spare guest capacity, then displaces a sleeping spot in that room.
  const occupiedExtraCapacity = Math.max(0, shared - sharingRooms * (guestLimit - baseBeds - perRoomExtras));
  const availableExtras = maxExtras - Math.min(occupiedExtraCapacity, sharingRooms * perRoomExtras);
  const availableBase = rooms * baseBeds - Math.max(0, occupiedExtraCapacity - sharingRooms * perRoomExtras);
  const minExtras = Math.max(0, bedsNeeded - availableBase);
  if (minExtras > availableExtras) return null;
  const extras = requestedExtras ?? minExtras;
  if (!Number.isInteger(extras) || extras < minExtras || extras > maxExtras) return null;
  const policy = hotelBedPolicy(hotel, room);
  const adultRate = policy.extraBedPricePerNight;
  const configuredChildRate = Number(policy.childExtraBedPricePerNight ?? NaN);
  const childRate = Number.isFinite(configuredChildRate) && configuredChildRate >= 0 ? configuredChildRate : adultRate;
  const included = wholeNumber(room.includedGuests, 1, baseBeds, baseBeds);
  const lostIncluded = Math.max(0, shared - sharingRooms * (guestLimit - included));
  const regularExtras = Math.max(0, bedsNeeded - minExtras - (rooms * included - lostIncluded));
  const adultRegularRate = Number(room.additionalGuestPrice ?? 0);
  const childRegularRate = Number(room.additionalChildPrice ?? adultRegularRate);
  let charges;
  for (let childExtras = Math.min(minExtras, kidsWithBed); childExtras >= Math.max(0, minExtras - adults); childExtras -= 1) {
    const remainingAdults = adults - (minExtras - childExtras);
    const remainingKids = kidsWithBed - childExtras;
    const childRegularExtras = childRegularRate <= adultRegularRate
      ? Math.min(regularExtras, remainingKids) : Math.max(0, regularExtras - remainingAdults);
    const regularCost = childRegularExtras * childRegularRate + (regularExtras - childRegularExtras) * adultRegularRate;
    const extraCost = childExtras * childRate + (extras - childExtras) * adultRate;
    if (!charges || regularCost + extraCost < charges.regularCost + charges.extraCost) {
      charges = { childExtras, regularCost, extraCost };
    }
  }
  return { minExtras, maxExtras, extras, shared, ...charges,
    nightly: rooms * Number(room.pricePerRoomPerNight || 0) + charges.regularCost + charges.extraCost };
}

export function roomsForParty(hotel, room, party) {
  if (!party?.adults) return { rooms: 0 };
  for (let rooms = 1; rooms <= 50; rooms += 1) {
    if (roomQuote(hotel, room, party, rooms)) return { rooms };
  }
  return { rooms: 51 };
}

export function bestRoomSetup(hotel, rooms, party) {
  if (!party?.adults) return null;
  let best = null;
  for (const room of rooms) {
    const minimum = roomsForParty(hotel, room, party).rooms;
    for (let count = Math.max(1, minimum); count <= 50; count += 1) {
      if (best && count * Number(room.pricePerRoomPerNight) > best.nightly) break;
      const quote = roomQuote(hotel, room, party, count);
      if (quote && (!best || quote.nightly < best.nightly)) best = { room, count, ...quote };
      if (quote?.minExtras === 0 && quote.regularCost === 0) break;
    }
  }
  return best;
}

export function extraBedsForRooms(hotel, room, party, rooms) {
  return roomQuote(hotel, room, party, rooms)?.minExtras ?? 0;
}
