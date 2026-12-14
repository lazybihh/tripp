import { hasMealConflict, mealLabel, mealOptions, selectedMeals } from "./planner/mealOptions.js";
import { GOA_INVENTORY_VERSION, normalizeGoaInventory, fillGoaPlaceTimes } from "./goaSeedInventory.js";
import { normalizeDefaultPlaceCatalog } from "./defaultPlaceCatalog.js";

export function optionalNumber(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export function foodSelectionsWithDefaults(menu = [], selectedIds = []) {
  const items = Array.isArray(menu) ? menu : [];
  const selected = new Set(Array.isArray(selectedIds) ? selectedIds : []);
  const choices = new Map();
  for (const item of items) {
    if (item?.mode !== "pick-one") continue;
    const category = String(item.category || "Other");
    const previous = choices.get(category);
    if (!previous || (optionalNumber(item.pricePerPersonPerDay) ?? Infinity) < (optionalNumber(previous.pricePerPersonPerDay) ?? Infinity)) choices.set(category, item);
  }
  for (const [category, cheapest] of choices) {
    const hasChoice = [...selected].some((id) => items.some((item) => item?.id === id && item.mode === "pick-one" && String(item.category || "Other") === category));
    if (!hasChoice && cheapest?.id) selected.add(cheapest.id);
  }
  return [...selected];
}

export function rebuildTransportLeg(planner, key, direction) {
  if (typeof key !== "string" || !key) return null;
  const [itemId, classId = ""] = key.split("::");
  const item = (planner?.transport || []).find((row) => String(row.id) === itemId &&
    row.active !== false &&
    (!row.direction || row.direction === "both" || row.direction === direction));
  if (!item) return null;
  const cls = classId ? (item.classes || []).find((row) => String(row.id) === classId) : null;
  if (classId && !cls) return null;
  const price = optionalNumber(cls?.price ?? item.price);
  if (price === undefined) return null;
  const returnPrice = cls
    ? optionalNumber(cls.returnPrice) ?? price
    : optionalNumber(item.returnPrice) ?? price;
  return {
    transportOption: key,
    name: item.name,
    mode: item.mode,
    className: cls?.name || "",
    pickupId: item.pickupId || "",
    pickupType: item.pickupType || "none",
    doorPickupFee: item.pickupType === "door" ? Math.max(0, optionalNumber(item.doorPickupFee) ?? 0) : 0,
    // where the traveller has to report (airport, bus stand, cab meeting point); return uses its own place
    reportPoint: String((direction === "checkout" ? item.returnReportPoint : item.reportPoint) || "").trim().slice(0, 160),
    departTime: direction === "checkout" ? item.returnDepartTime || item.departTime || "" : item.departTime || "",
    arriveTime: direction === "checkout" ? item.returnArriveTime || item.arriveTime || "" : item.arriveTime || "",
    arriveDayOffset: direction === "checkout"
      ? optionalNumber(item.returnArriveDayOffset) ?? 0
      : optionalNumber(item.arriveDayOffset) ?? 0,
    price: direction === "checkout" ? returnPrice : price,
  };
}

export function addTripDays(date, days) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const result = new Date(`${date}T00:00:00`);
  if (Number.isNaN(result.getTime())) return "";
  result.setDate(result.getDate() + Math.max(0, Number(days) || 0));
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, "0")}-${String(result.getDate()).padStart(2, "0")}`;
}

export function rebuildTripDetailsFromPlanner(planner, selection = {}, travellerUnits) {
  const trip = { ...selection };
  const hotelId = selection.hotel?.id || selection.hotel;
  const hotel = hotelId ? (planner?.hotels || []).find((item) => String(item.id) === String(hotelId)) : null;
  if (hotelId && !hotel) return { ok: false, message: "Choose a hotel offered by this destination." };
  if (hotel) {
    trip.hotel = hotel;
    if (hotel.meals) {
      const menu = mealOptions(hotel);
      const ids = Array.isArray(selection.foodSelections) ? selection.foodSelections : [];
      const chosen = selectedMeals(hotel, ids);
      if (new Set(ids).size !== ids.length || hasMealConflict(menu, chosen) || chosen.some(id => !menu.some(item => item.id === id))) {
        return { ok: false, message: "Choose food options offered by this hotel." };
      }
      trip.foodSelections = chosen;
      trip.mealPlan = mealLabel(hotel, chosen);
    } else {
      const mealPlan = hotel.mealPlan || "Room only";
      trip.mealPlan = mealPlan;
      const legacyMenu = Array.isArray(hotel.foodMenu) ? hotel.foodMenu : [];
      // Meals are now the two stable diet items per hotel; old saved menus stay readable
      // so drafts and bookings made before the change still pass validation.
      const dietIds = mealPlan !== "Room only" && hotel.id
        ? [`${hotel.id}-veg`, `${hotel.id}-nonveg`]
        : [];
      const allowed = new Set([...legacyMenu.map((item) => item.id), ...dietIds]);
      const requested = Array.isArray(selection.foodSelections) ? selection.foodSelections : [];
      if (requested.some((id) => !allowed.has(id))) {
        return { ok: false, message: "Choose food options offered by this hotel." };
      }
      if (dietIds.length) {
        // One diet per hotel, Veg unless non-veg was picked.
        const chosen = requested.find((id) => id === dietIds[1]) || dietIds[0];
        trip.foodSelections = [chosen];
      } else if (mealPlan === "Room only") {
        trip.foodSelections = [];
      } else {
        trip.foodSelections = foodSelectionsWithDefaults(legacyMenu, requested);
      }
    }
  } else {
    delete trip.hotel;
    delete trip.mealPlan;
    trip.foodSelections = [];
  }

  const outboundKey = selection.outbound?.transportOption || selection.transportOption;
  const returnKey = selection.return?.transportOption || outboundKey;
  const outbound = rebuildTransportLeg(planner, outboundKey, "checkin");
  const returnLeg = rebuildTransportLeg(planner, returnKey, "checkout");
  if (outboundKey && !outbound) return { ok: false, message: "Choose a valid outbound transport option for this destination." };
  if (returnKey && !returnLeg) return { ok: false, message: "Choose a valid return transport option for this destination." };

  if (outbound) {
    trip.outbound = { ...outbound, date: selection.date || "" };
    trip.transportOption = outbound.transportOption;
    trip.transportName = outbound.name;
    trip.transportClass = outbound.className;
    trip.transport = outbound.mode;
    trip.transportPrice = outbound.price * (Number.isFinite(travellerUnits) ? travellerUnits : 0);
  } else {
    delete trip.outbound;
    delete trip.transportOption;
    delete trip.transportName;
    delete trip.transportClass;
    delete trip.transportPrice;
  }
  if (returnLeg) trip.return = { ...returnLeg, date: addTripDays(selection.date, Number(selection.days || 1) - 1) };
  else delete trip.return;
  return { ok: true, trip };
}

// Merge destination gallery pages and the old flat planner inventory into place-owned activities.
const ACTIVITY_MOVES = {
  goa: {
    "place-goa-baga-parasailing": ["Baga Beach", "Parasailing", 1.5],
    "place-goa-2": ["Candolim Beach", "Jet Ski Ride", 1.5],
    "place-goa-3": ["Candolim Beach", "Dolphin-Watching Boat Trip", 2],
    "place-goa-jet-ski": ["Candolim Beach", "Jet Ski Ride", 1.5],
    "place-goa-dolphin-boat-trip": ["Candolim Beach", "Dolphin-Watching Boat Trip", 2],
    "place-goa-4": ["Calangute Beach", "Banana Boat Ride", 1],
    "place-goa-banana-boat": ["Calangute Beach", "Banana Boat Ride", 1],
    "place-goa-water-5": ["Calangute Beach", "Windsurfing", 2],
    "place-goa-water-4": ["Grande Island", "Scuba Diving", 2.5],
    "place-goa-scuba-diving": ["Grande Island", "Scuba Diving", 2.5],
    "place-goa-windsurfing": ["Calangute Beach", "Windsurfing", 2],
    "place-goa-13": ["Grande Island", "Snorkelling", 2],
    "place-goa-mandovi-cruise": ["Mandovi River", "River Cruise", 2],
    "place-goa-15": ["Mandovi River", "Kayaking", 1.5],
    "place-goa-spice-plantation": ["Spice Plantations, Ponda", "Plantation Tour", 2],
    "place-goa-14": ["Dudhsagar Falls", "Dudhsagar Trek", 3],
    "place-goa-17": ["Mhadei River", "River Rafting", 2],
  },
  manali: {
    "place-manali-4": ["Jogini Waterfall", "Waterfall Trail", 2],
    "place-manali-7": ["Beas Kund", "Kund Trek", 3],
    "place-manali-9": ["Solang Valley", "Paragliding", 1.5],
    "place-manali-10": ["Beas River", "River Rafting", 2],
    "place-manali-11": ["Hampta Pass", "Pass Trek", 3],
    "place-manali-12": ["Gulaba", "Snow Activities", 2],
  },
  kerala: {
    "place-kathakali-show-5": ["Kerala Kathakali Centre", "Kathakali Show", 2],
  },
  rishikesh: {
    "place-shivpuri-rafting-launch": ["Shivpuri Rafting Launch", "River Rafting", 3],
    "place-brahmpuri-rafting-point": ["Brahmpuri Rafting Point", "River Rafting", 2],
    "place-rishikesh-bungee-base": ["Rishikesh Bungee Base", "Bungee Jumping", 2],
    "place-marine-drive-rafting-point": ["Marine Drive Rafting Point", "River Rafting", 3],
    "place-mohanchatti-zipline-base": ["Mohanchatti Zipline Base", "Zipline", 1.5],
    "place-neer-garh-waterfall-3": ["Neer Garh Waterfall", "Waterfall Trail", 2],
    "place-patna-waterfall": ["Patna Waterfall", "Waterfall Walk", 2],
    "place-triveni-ghat": ["Triveni Ghat", "Evening Aarti", 1],
    "place-kunjapuri": ["Kunjapuri", "Temple Trail", 3],
    "place-laxman-jhula-area-1": ["Laxman Jhula Area", "River Viewpoint Visit", 1],
    "place-rishikesh-1": ["Shivpuri Rafting Launch", "River Rafting", 3],
    "place-rishikesh-2": ["Brahmpuri Rafting Point", "River Rafting", 2],
    "place-rishikesh-3": ["Rishikesh Bungee Base", "Bungee Jumping", 2],
    "place-rishikesh-4": ["Marine Drive Rafting Point", "River Rafting", 3],
    "place-rishikesh-5": ["Mohanchatti Zipline Base", "Zipline", 1.5],
    "place-rishikesh-6": ["Neer Garh Waterfall", "Waterfall Trail", 2],
    "place-rishikesh-8": ["Patna Waterfall", "Waterfall Walk", 2],
    "place-rishikesh-11": ["Triveni Ghat", "Evening Aarti", 1],
    "place-rishikesh-12": ["Kunjapuri", "Temple Trail", 3],
    "place-rishikesh-20": ["Kunjapuri", "Sunrise Viewpoint Visit", 2],
    "place-rishikesh-21": ["Laxman Jhula Area", "River Viewpoint Visit", 1],
  },
};

const slug = (value) => String(value || "").toLowerCase().trim()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const samePlace = (a, b) => slug(a) === slug(b);
const generatedPlaceDescription = (value) => {
  const text = String(value || "").trim();
  return /^explore\s+.+\.?$/i.test(text) ? "" : text;
};

// This function is pure and idempotent. Old activity ids are retained on their nested activity.
function migratePlacesInner(destination = {}) {
  const planner = destination.planner && typeof destination.planner === "object"
    ? destination.planner : {};
  if (planner.goaInventoryVersion === GOA_INVENTORY_VERSION) return destination;
  const current = Array.isArray(planner.places) ? planner.places : [];
  // A display gallery can coexist with saved places. Reimporting it would
  // replace matching places with gallery rows that have no activities.
  if (Array.isArray(planner.places) && planner.placesEditedByAdmin === true
    && current.every((place) => Array.isArray(place?.activities))) return destination;
  const legacyGallery = Array.isArray(destination.gallery) ? destination.gallery : [];
  const oldPlaces = current.length ? current : Array.isArray(destination.places) ? destination.places : [];
  const alreadyMigrated = !legacyGallery.length && oldPlaces.every((place) =>
    place && Array.isArray(place.activities)
  );
  if (alreadyMigrated) {
    const normalizedPlaces = oldPlaces.map((place) => ({
      ...place,
      description: generatedPlaceDescription(place.description) || `Visit ${place.name} and enjoy the surroundings.`,
      activities: (place.activities || []).map((activity) => {
        const { durationHours, startTime, ...cleanActivity } = activity;
        return {
          ...cleanActivity,
          description: generatedPlaceDescription(activity.description) || `${activity.name} at ${place.name}.`,
        };
      }),
    }));
    const migratedPlanner = { ...planner, places: normalizedPlaces };
    if (Array.isArray(planner.recommendedPackage?.activities)) {
      const keys = resolvePlaceActivityKeys({ planner: migratedPlanner }, planner.recommendedPackage.activities);
      if (keys.length === planner.recommendedPackage.activities.length) {
        migratedPlanner.recommendedPackage = { ...planner.recommendedPackage, activities: keys };
      }
    }
    delete migratedPlanner.gallery;
    const output = { ...destination, planner: migratedPlanner };
    delete output.gallery;
    delete output.places;
    return normalizeDefaultPlaceCatalog(normalizeGoaInventory(output));
  }

  const galleryByName = new Map(legacyGallery.filter((item) => item?.name)
    .map((item) => [slug(item.name), item]));
  const placeRows = [];
  const addPlace = (row, galleryItem) => {
    const name = String(row?.name || galleryItem?.name || "").trim();
    if (!name) return null;
    let place = placeRows.find((item) => samePlace(item.name, name));
    const extra = galleryItem?.place && typeof galleryItem.place === "object" ? galleryItem.place : {};
    if (!place) {
      place = {
        ...extra,
        ...(row || {}),
        id: String(row?.id || galleryItem?.id || `place-${slug(name)}`),
        name,
        image: String(extra.image || row?.image || galleryItem?.image || ""),
        description: generatedPlaceDescription(extra.description || row?.description),
        about: extra.about || row?.about || "",
        location: extra.location || row?.location || "",
        category: extra.category || row?.category || "",
        rating: extra.rating || row?.rating || "",
        reviews: extra.reviews || row?.reviews || "",
        legacyPlaceIds: row?.id && galleryItem?.id && String(row.id) !== String(galleryItem.id)
          ? [String(row.id)] : Array.isArray(row?.legacyPlaceIds) ? [...row.legacyPlaceIds] : [],
        duration: extra.duration || row?.duration || "",
        bestTime: extra.bestTime || row?.bestTime || "",
        tips: Array.isArray(extra.tips) ? [...extra.tips] : Array.isArray(row?.tips) ? [...row.tips] : [],
        entryCostPerPerson: Number.isFinite(Number(row?.entryCostPerPerson)) ? Number(row.entryCostPerPerson) : 0,
        durationHours: Number(row?.durationHours) || undefined,
        interest: String(row?.interest || ""),
        activities: Array.isArray(row?.activities) ? row.activities.map((activity) => {
          const { durationHours, startTime, ...cleanActivity } = activity;
          return cleanActivity;
        }) : [],
      };
      placeRows.push(place);
    } else {
      if (row?.id && String(row.id) !== String(place.id)) {
        place.legacyPlaceIds = [...new Set([...(place.legacyPlaceIds || []), String(row.id)])];
      }
      place.image = place.image || extra.image || galleryItem?.image || "";
      for (const field of ["about", "location", "category", "rating", "reviews", "duration", "bestTime"]) {
        if (!place[field] && extra[field]) place[field] = extra[field];
      }
      if (!place.description) place.description = generatedPlaceDescription(extra.description);
      if (!place.tips?.length && Array.isArray(extra.tips)) place.tips = [...extra.tips];
      if (!place.interest && row?.interest) place.interest = row.interest;
      if (!place.activities) place.activities = [];
    }
    if (!place.id) place.id = `place-${slug(name)}`;
    return place;
  };

  for (const galleryItem of legacyGallery) {
    const saved = current.find((row) => Array.isArray(row?.activities) && samePlace(row.name, galleryItem?.name));
    addPlace(saved || null, galleryItem);
  }
  const moves = ACTIVITY_MOVES[slug(destination.id || destination.slug)] || {};
  for (const old of oldPlaces) {
    const galleryItem = galleryByName.get(slug(old?.name));
    const move = moves[String(old?.id || "")];
    if (!move) {
      addPlace(old, galleryItem);
      continue;
    }
    const [placeName, activityName] = move;
    let place = placeRows.find((item) => samePlace(item.name, placeName));
    if (!place) {
      const matchedGallery = galleryByName.get(slug(placeName));
      place = addPlace({ id: `place-${slug(placeName)}`, name: placeName, interest: old.interest }, matchedGallery);
    }
    if (!place) continue;
    if (old.bestTimeOfDay && !place.bestTimeOfDay) place.bestTimeOfDay = old.bestTimeOfDay;
    const oldActivity = (place.activities || []).find((activity) =>
      activity.legacyIds?.includes(String(old.id)) || samePlace(activity.name, activityName)
    );
    if (oldActivity) {
      oldActivity.legacyIds = [...new Set([...(oldActivity.legacyIds || []), String(old.id)])];
      continue;
    }
    const baseId = `activity-${slug(activityName)}`;
    let id = baseId;
    let suffix = 2;
    while (place.activities.some((activity) => activity.id === id)) id = `${baseId}-${suffix++}`;
    place.activities.push({
      id,
      name: activityName,
      description: generatedPlaceDescription(old.description),
      image: old.image || "",
      interest: old.interest || place.interest || "",
      costPerPerson: Number.isFinite(Number(old.entryCostPerPerson)) ? Number(old.entryCostPerPerson) : 0,
      legacyIds: [String(old.id)],
    });
  }

  placeRows.forEach((place) => {
    if (!place.description) place.description = `Visit ${place.name} and enjoy the surroundings.`;
    (place.activities || []).forEach((activity) => {
      if (!activity.description) activity.description = `${activity.name} at ${place.name}.`;
    });
  });

  const migratedPlanner = { ...planner, places: placeRows };
  if (Array.isArray(planner.recommendedPackage?.activities)) {
    const legacyActivities = planner.recommendedPackage.activities;
    const canonicalActivities = resolvePlaceActivityKeys({ planner: migratedPlanner }, legacyActivities);
    if (canonicalActivities.length === legacyActivities.length) {
      migratedPlanner.recommendedPackage = { ...planner.recommendedPackage, activities: canonicalActivities };
    }
  }
  delete migratedPlanner.gallery;
  const output = { ...destination, planner: migratedPlanner };
  delete output.gallery;
  delete output.places;
  return normalizeDefaultPlaceCatalog(normalizeGoaInventory(output));
}

const interestId = (name) => `interest-${String(name).toLowerCase().trim()
  .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

// Every place and activity interest must exist in planner.interests, or checkTrip rejects a visible place.
// Returns the same object when nothing is missing, so an unchanged destination is not saved again.
export function ensurePlaceInterests(destination = {}) {
  const planner = destination?.planner;
  if (!planner || typeof planner !== "object") return destination;
  const interests = Array.isArray(planner.interests) ? planner.interests : [];
  const names = new Set(interests.map((interest) => interest?.name));
  const missing = [];
  for (const place of Array.isArray(planner.places) ? planner.places : []) {
    for (const name of [place?.interest, ...(place?.activities || []).map((item) => item?.interest)]) {
      if (typeof name !== "string" || !name.trim() || names.has(name)) continue;
      names.add(name);
      missing.push({ id: interestId(name), name });
    }
  }
  if (!missing.length) return destination;
  return { ...destination, planner: { ...planner, interests: [...interests, ...missing] } };
}

export function migratePlaces(destination = {}) {
  return ensurePlaceInterests(fillGoaPlaceTimes(migratePlacesInner(destination)));
}

// Resolve both the old flat place ids and the current place / place:activity keys.
export function resolvePlaceActivityKeys(destination, keys = []) {
  const places = destination?.planner?.places || [];
  const resolved = [];
  for (const value of keys) {
    const key = String(value);
    const exactPlace = places.find((place) => String(place.id || place.name) === key);
    if (exactPlace) {
      resolved.push(String(exactPlace.id || exactPlace.name));
      continue;
    }
    const legacyPlace = places.find((place) => (place.legacyPlaceIds || []).includes(key));
    if (legacyPlace) {
      resolved.push(String(legacyPlace.id || legacyPlace.name));
      continue;
    }
    const split = key.indexOf(":");
    if (split > 0) {
      const place = places.find((item) => String(item.id) === key.slice(0, split));
      if (place?.activities?.some((activity) => String(activity.id) === key.slice(split + 1))) resolved.push(key);
      continue;
    }
    const activity = places.flatMap((place) => (place.activities || []).map((item) => ({ place, item })))
      .find(({ item }) => (item.legacyIds || []).includes(key));
    if (activity) resolved.push(`${activity.place.id}:${activity.item.id}`);
  }
  return [...new Set(resolved)];
}

