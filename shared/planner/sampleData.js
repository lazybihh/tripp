// Editable sample rates for the starter destinations.
// A sample rate is lowered once, to 70% of the starter value, and rounded down to a whole
// multiple of ₹10. The version stamp makes the change run exactly once per record.
// Admin prices that differ from the starter value are never touched.
export const SAMPLE_RATES_VERSION = "sample-rates-70-v1";
export const SAMPLE_RATE_FACTOR = 0.7;
export const MIN_SAMPLE_RATE = 10;

// ₹800 -> ₹560, ₹790 -> ₹550. Free and blank stay as they are.
// A rate at or below ₹10 is returned unchanged; the caller reports it for review.
export function reduceSampleRate(value) {
  const price = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isFinite(price) || price <= 0) return value;
  if (price <= MIN_SAMPLE_RATE) return value;
  return Math.max(MIN_SAMPLE_RATE, Math.floor((price * SAMPLE_RATE_FACTOR) / 10) * 10);
}

export const isWholeTen = (value) => {
  const price = Number(value);
  return Number.isFinite(price) && price > 0 && price % 10 === 0;
};

// 50% of the reduced adult fare, rounded down to ₹10, with a ₹10 floor.
export function childFareFor(adultFare, share = 0.5) {
  const price = Number(adultFare);
  if (!Number.isFinite(price) || price <= 0) return 0;
  if (price <= MIN_SAMPLE_RATE) return price;
  return Math.max(MIN_SAMPLE_RATE, Math.floor((price * share) / 10) * 10);
}

// A saved child policy for one sample ticket. A flat vehicle fare covers the whole vehicle,
// so children travel at no extra charge and count toward its capacity.
export function sampleTicketPricing(adultFare, { flat = false } = {}) {
  const price = Number(adultFare);
  if (!Number.isFinite(price) || price <= 0) return { mode: "free" };
  if (flat) return { mode: "group" };
  return {
    mode: "age",
    bands: [
      { from: 0, to: 4, unit: "fixed", amount: 0 },
      { from: 5, to: 11, unit: "fixed", amount: childFareFor(price, 0.5) },
      { from: 12, to: 17, unit: "fixed", amount: childFareFor(price, 0.75) },
    ],
  };
}

const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);
const same = (seed, current) => seed === undefined || seed === null || Number(seed) === Number(current);
const priceOf = (value) => {
  const price = Number(value);
  return value === "" || value === null || value === undefined || !Number.isFinite(price) ? null : price;
};

// Scale one price field. `seedValue` is the original starter price; when the record no
// longer matches it, the value was edited by an admin and is kept.
function scaleField(record, field, seedValue, report, label) {
  const current = priceOf(record?.[field]);
  if (current === null || current <= 0 || !same(seedValue, current)) return record;
  const next = reduceSampleRate(current);
  if (next === current) {
    report.skipped.push({ label, reason: "at or below ₹10; kept for review", value: current });
    return record;
  }
  report.changes.push({ label, from: current, to: next });
  return { ...record, [field]: next };
}

function scaleMeals(hotel, seedHotel, report, label) {
  if (!isObject(hotel.meals)) return hotel;
  const meals = {};
  let changed = false;
  for (const [meal, rates] of Object.entries(hotel.meals)) {
    if (!isObject(rates)) { meals[meal] = rates; continue; }
    const next = {};
    for (const [diet, price] of Object.entries(rates)) {
      const seedPrice = seedHotel?.meals?.[meal]?.[diet];
      const current = priceOf(price);
      if (current === null || current <= 0 || !same(seedPrice, current)) { next[diet] = price; continue; }
      const scaled = reduceSampleRate(current);
      if (scaled === current) {
        report.skipped.push({ label: `${label} ${meal} ${diet}`, reason: "at or below ₹10; kept for review", value: current });
        next[diet] = price;
        continue;
      }
      report.changes.push({ label: `${label} ${meal} ${diet}`, from: current, to: scaled });
      next[diet] = scaled;
      changed = true;
    }
    meals[meal] = next;
  }
  return changed ? { ...hotel, meals } : hotel;
}

function scaleTicket(ticket, seedTicket, report, label) {
  let next = ticket;
  const adult = priceOf(next.price);
  if (adult !== null && adult > 0) {
    next = scaleField(next, "price", seedTicket?.price, report, `${label} adult fare`);
  }
  const seedReturn = seedTicket?.returnPrice;
  if (priceOf(next.returnPrice) !== null && priceOf(next.returnPrice) > 0) {
    next = scaleField(next, "returnPrice", seedReturn, report, `${label} return fare`);
  }
  next = scaleField(next, "doorPickupFee", seedTicket?.doorPickupFee, report, `${label} door pickup`);
  if (Array.isArray(next.classes)) {
    next = {
      ...next,
      classes: next.classes.map((cls) => {
        const seedClass = seedTicket?.classes?.find((row) => row.id === cls.id);
        let scaled = scaleField(cls, "price", seedClass?.price, report, `${label} ${cls.name || cls.id} fare`);
        if (priceOf(scaled.returnPrice) !== null && priceOf(scaled.returnPrice) > 0) {
          scaled = scaleField(scaled, "returnPrice", seedClass?.returnPrice, report, `${label} ${cls.name || cls.id} return fare`);
        }
        return scaled;
      }),
    };
  }
  // Rebuild the child policy from the final adult price. The band data is a sample policy,
  // not an admin setting, so it follows the fare exactly once.
  const finalAdult = priceOf(next.price);
  const flat = next.priceType !== "perPerson" && next.priceType !== undefined && next.priceType !== "";
  if (finalAdult !== null && finalAdult > 0) {
    next = { ...next, pricing: sampleTicketPricing(finalAdult, { flat }) };
    const finalReturn = priceOf(next.returnPrice);
    if (finalReturn !== null && finalReturn > 0) next = { ...next, returnPricing: sampleTicketPricing(finalReturn, { flat }) };
    if (Array.isArray(next.classes)) {
      next.classes = next.classes.map((cls) => {
        const fare = priceOf(cls.price);
        if (fare === null || fare <= 0) return cls;
        const clsFlat = cls.priceType ? cls.priceType !== "perPerson" : flat;
        const withPricing = { ...cls, pricing: sampleTicketPricing(fare, { flat: clsFlat }) };
        const back = priceOf(cls.returnPrice);
        return back !== null && back > 0 ? { ...withPricing, returnPricing: sampleTicketPricing(back, { flat: clsFlat }) } : withPricing;
      });
    }
  }
  return next;
}

// Scale every editable sample rate on one destination.
// `seed` is the untrimmed starter record. Omit it only for a fresh seed record.
export function scaleSampleDestination(destination, seed = null) {
  const planner = destination?.planner;
  const report = { changes: [], skipped: [] };
  if (!planner || planner.sampleRatesVersion === SAMPLE_RATES_VERSION) return { destination, ...report, changed: false };
  const seedPlanner = seed?.planner || seed || null;

  const hotels = (planner.hotels || []).map((hotel) => {
    const seedHotel = seedPlanner?.hotels?.find((row) => row.id === hotel.id);
    let next = { ...hotel };
    for (const field of ["pricePerPersonPerDay", "pricePerNight", "extraBedPricePerNight", "childExtraBedPricePerNight", "vegPricePerPersonPerDay", "nonVegPricePerPersonPerDay"]) {
      if (priceOf(next[field]) === null) continue;
      next = scaleField(next, field, seedHotel?.[field], report, `${hotel.name || hotel.id} ${field}`);
    }
    if (Array.isArray(next.rooms)) {
      next = {
        ...next,
        rooms: next.rooms.map((room) => {
          const seedRoom = seedHotel?.rooms?.find((row) => row.id === room.id);
          return scaleField(room, "pricePerRoomPerNight", seedRoom?.pricePerRoomPerNight, report, `${hotel.name || hotel.id} ${room.label || room.id}`);
        }),
      };
    }
    return scaleMeals(next, seedHotel, report, hotel.name || hotel.id);
  });
  let changed = hotels.some((hotel, index) => hotel !== planner.hotels[index]);

  const transport = (planner.transport || []).map((ticket) => {
    const seedTicket = seedPlanner?.transport?.find((row) => row.id === ticket.id);
    const next = scaleTicket(ticket, seedTicket, report, ticket.name || ticket.id);
    return next;
  });
  changed = changed || transport.some((ticket, index) => ticket !== planner.transport[index]);

  const places = (planner.places || []).map((place) => {
    const seedPlace = seedPlanner?.places?.find((row) => row.id === place.id);
    let next = scaleField(place, "entryCostPerPerson", seedPlace?.entryCostPerPerson, report, `${place.name || place.id} entry`);
    const entry = priceOf(next.entryCostPerPerson);
    if (entry !== null) next = { ...next, admissionPricing: entry > 0 ? sampleTicketPricing(entry) : { mode: "free" } };
    if (Array.isArray(next.activities)) {
      next = {
        ...next,
        activities: next.activities.map((activity) => {
          const seedActivity = seedPlace?.activities?.find((row) => row.id === activity.id);
          const scaled = scaleField(activity, "costPerPerson", seedActivity?.costPerPerson, report, `${activity.name || activity.id}`);
          const fare = priceOf(scaled.costPerPerson);
          return fare !== null ? { ...scaled, pricing: fare > 0 ? sampleTicketPricing(fare) : { mode: "free" } } : scaled;
        }),
      };
    }
    return next;
  });
  changed = changed || places.some((place, index) => place !== planner.places[index]);

  const nextPlanner = changed
    ? { ...planner, hotels, transport, places, sampleRatesVersion: SAMPLE_RATES_VERSION }
    : { ...planner, sampleRatesVersion: SAMPLE_RATES_VERSION };
  return {
    destination: { ...destination, planner: nextPlanner },
    changed: true, // the version stamp always writes once
    ...report,
  };
}
