import { hasMealConflict, mealOptions, validMealOptions } from "../../shared/planner/mealOptions.js";
// DESTINATIONS              mounted at /api/destinations
//
//   GET  /api/destinations           every public page      -> the whole list, in order
//   PUT  /api/destinations           Admin > Destinations   -> replaces the WHOLE list
//
//   Texts of the Destinations page (Admin > Destinations Page):
//   GET  /api/destinations/page          the website
//   GET  /api/destinations/page/editor   Admin
//   PUT  /api/destinations/page          Admin saves changed fields
//   POST /api/destinations/page/commit   Admin "Save permanently"
//   POST /api/destinations/page/revert   Admin "Undo all"
//
// React side: frontend/src/services/destinationService.js
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Destination from "../models/Destination.js";
import DestinationsPageContent, { destinationsPageContentMeta } from "../models/DestinationsPageContent.js";
import { parseMinutes as parseClockMinutes, scheduleTimeError } from "../utils/plannerRules.js";
import { migratePlaces } from "../../shared/migratePlaces.js";
import { resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";




// Destination and embedded planner validation.
// Rules for the destinations list (checked before the admin's list is saved), including the trip-planner data of each destination.

const PLANNER_STAY_TYPES = ["Hotel", "Hostel", "Resort", "Villa"];
const PLANNER_TRANSPORT_MODES = ["Flight", "Train", "Bus", "Car", "Bike", "Local"];
const PLANNER_PRICE_TYPES = ["perPerson", "perTrip", "perDay"];
const MAX_INTEREST_NAME = 40;

function migratePlannerInventory(destination) {
  if (!destination?.planner) return destination;
  const planner = destination.planner;
  return {
    ...destination,
    planner: {
      ...planner,
      hotels: (planner.hotels || []).map((hotel) => {
        if (Array.isArray(hotel.rooms) && hotel.rooms.length) return hotel;
        const legacyPrice = Number(hotel.pricePerPersonPerDay ?? hotel.pricePerNight);
        if (!Number.isFinite(legacyPrice) || legacyPrice < 0) return hotel;
        return { ...hotel, rooms: [{ id: "legacy-room", label: "Standard room", capacity: 2, pricePerRoomPerNight: legacyPrice * 2, available: true }] };
      }),
      transport: (planner.transport || []).map((item) => ({ ...item, direction: item.direction || "both" })),
    },
  };
}

// The admin is the only one who changes a destination's planner. Remember that the places were saved
// by the admin, so the one-time starter lists can never replace them later.
export function markPlacesEditedByAdmin(destination) {
  if (!destination || typeof destination !== "object" || Array.isArray(destination)) return destination;
  const planner = destination.planner;
  if (!planner || typeof planner !== "object" || Array.isArray(planner)) return destination;
  return { ...destination, planner: { ...planner, placesEditedByAdmin: true } };
}

// Strip the former destination-specific copies of global schedule clock values on save.
// Reads continue to accept old stored records; scheduleSettings ignores these values.
export function stripLegacyScheduleTimes(destination) {
  const schedule = destination?.planner?.schedule;
  if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) return destination;
  const { dayStart, dayEnd, ...localSchedule } = schedule;
  void dayStart;
  void dayEnd;
  const timing = localSchedule.timing;
  if (timing && typeof timing === "object" && !Array.isArray(timing)) {
    const {
      latestFirstActivity,
      eveningStartsAt,
      nightStartsAt,
      eveningEndsAt,
      ...localTiming
    } = timing;
    void latestFirstActivity;
    void eveningStartsAt;
    void nightStartsAt;
    void eveningEndsAt;
    localSchedule.timing = localTiming;
  }
  const meals = localSchedule.meals;
  if (meals && typeof meals === "object" && !Array.isArray(meals)) {
    localSchedule.meals = { ...meals };
    for (const key of ["breakfast", "lunch", "dinner"]) {
      const meal = meals[key];
      if (meal && typeof meal === "object" && !Array.isArray(meal)) {
        const { start, ...localMeal } = meal;
        void start;
        localSchedule.meals[key] = localMeal;
      }
    }
  }
  return {
    ...destination,
    planner: {
      ...destination.planner,
      schedule: localSchedule,
    },
  };
}

// Checks the destinations list before saving it
export function checkDestinations(list) {
  if (!Array.isArray(list)) throw new HttpError(400, "Destinations must be a list.");
  if (list.length > 500) throw new HttpError(400, "Too many destinations.");

  const usedIds = new Set();
  const usedSlugs = new Set();
  list.forEach((destination) => {
    const complete = destination && typeof destination === "object" && destination.id && destination.slug && destination.name;
    if (!complete) throw new HttpError(400, "Every destination needs an id, a slug and a name.");

    if (usedIds.has(destination.id)) {
      throw new HttpError(400, 'Destination ID "' + destination.id + '" is already in use.');
    }
    if (usedSlugs.has(destination.slug)) {
      throw new HttpError(400, 'Destination URL "/destinations/' + destination.slug + '" is already in use.');
    }
    if (destination.planner !== undefined && destination.planner !== null) {
      checkPlanner(destination.planner);
    }
    usedIds.add(destination.id);
    usedSlugs.add(destination.slug);
  });
}

function validatePricing(pricing, label) {
  if (pricing === undefined) return;
  if (!pricing || !["legacy", "free", "same", "age", "group", "venue", "unconfirmed"].includes(pricing.mode)) {
    throw new HttpError(400, `${label} has an invalid pricing type.`);
  }
  if (pricing.minAge !== undefined && (!Number.isInteger(pricing.minAge) || pricing.minAge < 0 || pricing.minAge > 17)) {
    throw new HttpError(400, `${label} minimum age must be 0 to 17.`);
  }
  if (pricing.mode !== "age") return;
  if (!Array.isArray(pricing.bands) || !pricing.bands.length || pricing.bands.length > 18) {
    throw new HttpError(400, `${label} needs at least one child rate.`);
  }
  const covered = new Set();
  for (const band of pricing.bands) {
    if (!band || !Number.isInteger(band.from) || !Number.isInteger(band.to) || band.from < 0 ||
        band.to > 17 || band.from > band.to || !["fixed", "percent"].includes(band.unit) ||
        typeof band.amount !== "number" || !Number.isFinite(band.amount) || band.amount < 0 ||
        (band.unit === "percent" && band.amount > 100)) {
      throw new HttpError(400, `${label} has an invalid child age band or amount.`);
    }
    for (let age = band.from; age <= band.to; age += 1) {
      if (covered.has(age)) throw new HttpError(400, `${label} child age bands overlap.`);
      covered.add(age);
    }
  }
}

function plannerNumber(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new HttpError(400, `${label} must be a number greater than or equal to zero.`);
  }
}

function plannerRows(planner, field, usedIds, idRequired = true) {
  const rows = planner[field];
  if (rows === undefined) return [];
  if (!Array.isArray(rows) || rows.length > 50) {
    throw new HttpError(400, `Planner ${field} must be a list of no more than 50 items.`);
  }
  rows.forEach((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new HttpError(400, `Every planner ${field} item must be an object.`);
    }
    if (idRequired || row.id !== undefined) {
      if (typeof row.id !== "string" || !row.id.trim()) {
        throw new HttpError(400, `Every planner ${field} item needs an ID.`);
      }
      if (usedIds.has(row.id)) throw new HttpError(400, `Planner item ID "${row.id}" is already in use.`);
      usedIds.add(row.id);
    }
  });
  return rows;
}

function checkPlanner(planner) {
  if (!planner || typeof planner !== "object" || Array.isArray(planner)) {
    throw new HttpError(400, "Planner must be an object.");
  }
  if (planner.enabled !== undefined && typeof planner.enabled !== "boolean") {
    throw new HttpError(400, "Planner enabled must be true or false.");
  }
  if (planner.minDays !== undefined) {
    plannerNumber(planner.minDays, "Planner minimum days");
    if (!Number.isInteger(planner.minDays)) throw new HttpError(400, "Planner minimum days must be a whole number.");
  }
  if (planner.maxDays !== undefined) {
    plannerNumber(planner.maxDays, "Planner maximum days");
    if (!Number.isInteger(planner.maxDays)) throw new HttpError(400, "Planner maximum days must be a whole number.");
  }
  if (planner.minDays !== undefined && planner.maxDays !== undefined && planner.minDays > planner.maxDays) {
    throw new HttpError(400, "Planner minimum days cannot be greater than maximum days.");
  }
  if (planner.recommendedPackages !== undefined && !Array.isArray(planner.recommendedPackages)) {
    throw new HttpError(400, "Recommendations must be a list.");
  }
  const packages = [...(planner.recommendedPackages || [])];
  if (planner.recommendedPackage != null) packages.push(planner.recommendedPackage);
  for (const recommended of packages) {
    // "timeOfDay" is still allowed on old saved packages; it is ignored.
    const fields = ["days", "date", "hotelId", "pickupCityId", "transportOption", "returnTransportOption", "interests", "activities", "foodSelections", "timeOfDay"];
    if (!recommended || typeof recommended !== "object" || Array.isArray(recommended) ||
      Object.keys(recommended).some((key) => !fields.includes(key))) {
      throw new HttpError(400, "Recommended package contains unsupported fields.");
    }
    if (recommended.days !== undefined &&
      (typeof recommended.days !== "number" || !Number.isInteger(recommended.days))) {
      throw new HttpError(400, "Recommended package days must be a whole number.");
    }
    for (const field of ["date", "hotelId", "pickupCityId", "transportOption", "returnTransportOption", "timeOfDay"]) {
      if (recommended[field] !== undefined && typeof recommended[field] !== "string") {
        throw new HttpError(400, `Recommended package ${field} must be text.`);
      }
    }
    if (recommended.interests !== undefined &&
      (!Array.isArray(recommended.interests) ||
        recommended.interests.length > 50 ||
        recommended.interests.some((name) => typeof name !== "string"))) {
      throw new HttpError(400, "Recommended package activities must be a list of up to 50 names.");
    }
    if (recommended.activities !== undefined &&
      (!Array.isArray(recommended.activities) || recommended.activities.length > 100 ||
        recommended.activities.some((key) => typeof key !== "string"))) {
      throw new HttpError(400, "Recommended package activities must be a list of up to 100 place IDs.");
    }
    if (recommended.foodSelections !== undefined) {
      if (!Array.isArray(recommended.foodSelections) || recommended.foodSelections.length > 20 ||
        recommended.foodSelections.some((id) => typeof id !== "string" || !id.trim())) {
        throw new HttpError(400, "Recommended package meals must be a list of up to 20 meal IDs.");
      }
      // Meal IDs must belong to the hotel's saved meal configuration on this destination.
      const hotel = (planner.hotels || []).find((row) => row.id === recommended.hotelId);
      if (hotel) {
        const menu = mealOptions(hotel);
        const allowed = new Set(menu.map((item) => item.id));
        if (hasMealConflict(menu, recommended.foodSelections) || recommended.foodSelections.some((id) => !allowed.has(id))) {
          throw new HttpError(400, "Recommended package meals must come from the selected hotel.");
        }
      }
    }
  }

  const usedIds = new Set();
  const hotels = plannerRows(planner, "hotels", usedIds);
  hotels.forEach((hotel) => {
    if (!PLANNER_STAY_TYPES.includes(hotel.type)) throw new HttpError(400, "Planner hotel type is not supported.");
    if (hotel.pricePerPersonPerDay !== undefined || hotel.pricePerNight !== undefined) {
      plannerNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight, "Planner hotel price per person per day");
    }
    if (hotel.rating !== undefined) plannerNumber(hotel.rating, "Planner hotel rating");
    if (hotel.childExtraBedPricePerNight != null) plannerNumber(hotel.childExtraBedPricePerNight, "Child extra-bed price");
    if (hotel.sharingChildrenPerRoom !== undefined &&
      (!Number.isInteger(hotel.sharingChildrenPerRoom) || hotel.sharingChildrenPerRoom < 0 || hotel.sharingChildrenPerRoom > 4)) {
      throw new HttpError(400, "Choose 0 to 4 children sharing beds per room.");
    }
    if (hotel.stars !== undefined && (!Number.isInteger(hotel.stars) || hotel.stars < 1 || hotel.stars > 5)) {
      throw new HttpError(400, "Planner hotel stars must be a whole number from 1 to 5.");
    }
    if (hotel.images !== undefined &&
      (!Array.isArray(hotel.images) || hotel.images.length > 20 || hotel.images.some((src) => typeof src !== "string"))) {
      throw new HttpError(400, "Planner hotel images must be a list of up to 20 image links.");
    }
    if (hotel.freeBedAge !== undefined && hotel.freeBedAge !== "" && hotel.freeBedAge !== null) {
      const age = Number(hotel.freeBedAge);
      if (!Number.isInteger(age) || age < 0 || age > 17) {
        throw new HttpError(400, "Hotel free bed age must be a whole number from 0 to 17.");
      }
    }
    if (hotel.extraBedsPerRoom !== undefined && hotel.extraBedsPerRoom !== "" && hotel.extraBedsPerRoom !== null) {
      const count = Number(hotel.extraBedsPerRoom);
      if (!Number.isInteger(count) || count < 0 || count > 2) {
        throw new HttpError(400, "Hotel extra beds per room must be 0, 1 or 2.");
      }
    }
    if (hotel.extraBedPricePerNight !== undefined && hotel.extraBedPricePerNight !== "" && hotel.extraBedPricePerNight !== null) {
      plannerNumber(hotel.extraBedPricePerNight, "Hotel extra bed price per night");
    }
    if (hotel.rooms !== undefined) {
      if (!Array.isArray(hotel.rooms) || hotel.rooms.length < 1 || hotel.rooms.length > 30) {
        throw new HttpError(400, "Every hotel needs at least one room type.");
      }
      const roomIds = new Set();
      hotel.rooms.forEach((room) => {
        if (!room || typeof room.id !== "string" || !room.id.trim() || roomIds.has(room.id)) {
          throw new HttpError(400, "Every room type needs a unique ID.");
        }
        roomIds.add(room.id);
        if (typeof room.label !== "string" || !room.label.trim()) throw new HttpError(400, "Every room type needs a label.");
        if (![2, 3, 4].includes(room.capacity)) throw new HttpError(400, "Room capacity must be 2, 3 or 4 guests.");
        if (room.beds !== undefined) {
          if (!room.beds || typeof room.beds !== "object" || Array.isArray(room.beds)) {
            throw new HttpError(400, "Room beds must be a list of bed counts.");
          }
          for (const type of ["double", "single", "sofa"]) {
            const value = room.beds[type];
            if (value === undefined) continue;
            if (!Number.isInteger(value) || value < 0 || value > 4) {
              throw new HttpError(400, "Room bed counts must be whole numbers from 0 to 4.");
            }
          }
        }
        if (room.maxGuests !== undefined && (!Number.isInteger(room.maxGuests) || room.maxGuests < 1 || room.maxGuests > 50)) {
          throw new HttpError(400, "Room maximum guests must be a whole number from 1 to 50.");
        }
        if (room.extraBedsPerRoom != null && (!Number.isInteger(room.extraBedsPerRoom) ||
            room.extraBedsPerRoom < 0 || room.extraBedsPerRoom > 2)) {
          throw new HttpError(400, "Choose 0 to 2 extra beds for this room.");
        }
        if (room.includedGuests != null && (!Number.isInteger(room.includedGuests) || room.includedGuests < 1 ||
          room.includedGuests > 16)) throw new HttpError(400, "Choose a valid included guest count.");
        for (const field of ["extraBedPricePerNight", "childExtraBedPricePerNight", "additionalGuestPrice", "additionalChildPrice"]) {
          if (room[field] != null) plannerNumber(room[field], "Room supplement");
        }
        plannerNumber(room.pricePerRoomPerNight, "Room price per night");
        if (room.available !== undefined && typeof room.available !== "boolean") throw new HttpError(400, "Room availability must be true or false.");
      });
    } else if (hotel.pricePerPersonPerDay === undefined && hotel.pricePerNight === undefined) {
      throw new HttpError(400, "Every hotel needs room types or a legacy per-person price.");
    }
    if (hotel.inclusions !== undefined && (!Array.isArray(hotel.inclusions) || hotel.inclusions.some((item) => typeof item !== "string"))) {
      throw new HttpError(400, "Hotel inclusions must be a list of text values.");
    }
    if (hotel.meals !== undefined && !validMealOptions(hotel.meals)) {
      throw new HttpError(400, "Invalid meal options or prices.");
    }
    if (hotel.mealPlan !== undefined && !["Room only", "Breakfast", "Half board", "Full board"].includes(hotel.mealPlan)) {
      throw new HttpError(400, "Hotel meal plan is not supported.");
    }
    if (hotel.mealsCovered !== undefined && typeof hotel.mealsCovered !== "string") {
      throw new HttpError(400, "Hotel meals covered must be text.");
    }
    if (hotel.vegPricePerPersonPerDay !== undefined && hotel.vegPricePerPersonPerDay !== "" && hotel.vegPricePerPersonPerDay !== null) {
      plannerNumber(hotel.vegPricePerPersonPerDay, "Hotel veg meal price per person per day");
    }
    if (hotel.nonVegPricePerPersonPerDay !== undefined && hotel.nonVegPricePerPersonPerDay !== "" && hotel.nonVegPricePerPersonPerDay !== null) {
      plannerNumber(hotel.nonVegPricePerPersonPerDay, "Hotel non-veg meal price per person per day");
    }
    if (hotel.foodMenu !== undefined) {
      if (!Array.isArray(hotel.foodMenu) || hotel.foodMenu.length > 100) throw new HttpError(400, "Hotel food menu must be a list of up to 100 items.");
      const foodIds = new Set();
      hotel.foodMenu.forEach((item) => {
        if (!item || typeof item.id !== "string" || !item.id.trim() || foodIds.has(item.id)) throw new HttpError(400, "Every food option needs a unique ID.");
        foodIds.add(item.id);
        if (typeof item.name !== "string" || !item.name.trim() || typeof item.category !== "string" || !item.category.trim()) throw new HttpError(400, "Every food option needs a name and category.");
        if (!["pick-one", "add-on"].includes(item.mode)) throw new HttpError(400, "Food option mode must be pick-one or add-on.");
        plannerNumber(item.pricePerPersonPerDay, "Food option price per person per day");
      });
    }
  });

  const transport = plannerRows(planner, "transport", usedIds);
  transport.forEach((item) => {
    if (!PLANNER_TRANSPORT_MODES.includes(item.mode)) throw new HttpError(400, "Planner transport mode is not supported.");
    if (!PLANNER_PRICE_TYPES.includes(item.priceType)) throw new HttpError(400, "Planner transport price type is not supported.");
    plannerNumber(item.price, "Planner transport price");
    validatePricing(item.pricing, "Transport fare");
    validatePricing(item.returnPricing, "Return fare");
    if (item.direction !== undefined && !["checkin", "checkout", "both"].includes(item.direction)) throw new HttpError(400, "Transport direction must be checkin, checkout or both.");
    if (item.pickupId !== undefined && typeof item.pickupId !== "string") throw new HttpError(400, "Transport pickupId must be text.");
    if (item.pickupType !== undefined && !["none", "door", "point"].includes(item.pickupType)) {
      throw new HttpError(400, "Transport pickupType must be none, door or point.");
    }
    for (const field of ["reportPoint", "returnReportPoint"]) {
      if (item[field] !== undefined && item[field] !== null && typeof item[field] !== "string") {
        throw new HttpError(400, `Transport ${field} must be text.`);
      }
      if (typeof item[field] === "string" && item[field].trim().length > 160) {
        throw new HttpError(400, `Transport ${field} must be 160 characters or less.`);
      }
    }
    if (item.doorPickupFee !== undefined && item.doorPickupFee !== null && item.doorPickupFee !== "") {
      plannerNumber(item.doorPickupFee, "Door pickup fee");
    }
    if (item.active !== undefined && typeof item.active !== "boolean") {
      throw new HttpError(400, "Transport active flag must be true or false.");
    }
    // Optional run dates. daysOfWeek uses 0 (Sunday) to 6 (Saturday); availableDates uses YYYY-MM-DD.
    if (item.daysOfWeek !== undefined) {
      if (!Array.isArray(item.daysOfWeek) || item.daysOfWeek.length > 7 ||
        item.daysOfWeek.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
        throw new HttpError(400, "Transport daysOfWeek must be a list of whole numbers from 0 (Sunday) to 6 (Saturday).");
      }
    }
    if (item.availableDates !== undefined) {
      if (!Array.isArray(item.availableDates) || item.availableDates.length > 400 ||
        item.availableDates.some((date) => typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00`).getTime()))) {
        throw new HttpError(400, "Transport availableDates must be a list of dates in YYYY-MM-DD format.");
      }
    }
    if (item.pickupPoints !== undefined) {
      if (!Array.isArray(item.pickupPoints) || item.pickupPoints.length > 50) {
        throw new HttpError(400, "Transport pickupPoints must be a list of up to 50 items.");
      }
      item.pickupPoints.forEach((pt) => {
        if (!pt || typeof pt !== "object" || typeof pt.id !== "string" || !pt.id.trim() || typeof pt.name !== "string" || !pt.name.trim()) {
          throw new HttpError(400, "Every pickup point needs an ID and name.");
        }
        if (pt.fee !== undefined && pt.fee !== null && pt.fee !== "") plannerNumber(pt.fee, "Pickup point fee");
      });
    }
    if (item.returnPrice !== undefined && item.returnPrice !== null && item.returnPrice !== "") plannerNumber(item.returnPrice, "Planner return transport price");
    const validTime = (value) => value === undefined || value === "" ||
      (typeof value === "string" && /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(value));
    for (const field of ["departTime", "arriveTime", "returnDepartTime", "returnArriveTime"]) {
      if (!validTime(item[field])) throw new HttpError(400, `Planner transport ${field} must be a valid 24-hour time.`);
    }
    // Ticket times are required. Old routes that have no times at all still load (the admin
    // shows an "Add ticket times" warning); a leg with only one of its two times is rejected.
    for (const [depart, arrive, label] of [["departTime", "arriveTime", "going"], ["returnDepartTime", "returnArriveTime", "return"]]) {
      const hasDepart = Boolean(item[depart]);
      const hasArrive = Boolean(item[arrive]);
      if (hasDepart !== hasArrive) {
        throw new HttpError(400, `Set both the ${label} departure and arrival times, or leave both blank.`);
      }
    }
    const earlierSameDay = (depart, arrive, offset) => depart && arrive && Number(offset || 0) === 0 && arrive < depart;
    if (earlierSameDay(item.departTime, item.arriveTime, item.arriveDayOffset)) throw new HttpError(400, "Going arrival cannot be before departure on the same day.");
    if (earlierSameDay(item.returnDepartTime, item.returnArriveTime, item.returnArriveDayOffset)) throw new HttpError(400, "Return arrival cannot be before departure on the same day.");
    for (const field of ["arriveDayOffset", "returnArriveDayOffset"]) {
      if (item[field] !== undefined && (!Number.isInteger(item[field]) || item[field] < 0 || item[field] > 7)) throw new HttpError(400, `Planner transport ${field} must be a whole number from 0 to 7.`);
    }
    if (item.classes !== undefined) {
      if (!Array.isArray(item.classes) || item.classes.length > 20) {
        throw new HttpError(400, "Planner transport classes must be a list of no more than 20 items.");
      }
      const classIds = new Set();
      item.classes.forEach((cls) => {
        if (!cls || typeof cls.id !== "string" || !cls.id.trim() || classIds.has(cls.id)) {
          throw new HttpError(400, "Every transport ticket class needs a unique ID.");
        }
        classIds.add(cls.id);
        if (typeof cls.name !== "string" || !cls.name.trim()) {
          throw new HttpError(400, "Every transport ticket class needs a name.");
        }
        plannerNumber(cls.price, "Planner ticket price");
        validatePricing(cls.pricing, "Class fare");
        validatePricing(cls.returnPricing, "Class return fare");
        if (cls.returnPrice !== undefined && cls.returnPrice !== null && cls.returnPrice !== "") plannerNumber(cls.returnPrice, "Planner ticket return price");
        if (cls.priceType !== undefined && !PLANNER_PRICE_TYPES.includes(cls.priceType)) {
          throw new HttpError(400, "Planner ticket price type is not supported.");
        }
      });
    }
  });

  const interests = plannerRows(planner, "interests", usedIds, false);
  const usedInterestNames = new Set();
  interests.forEach((interest) => {
    const name = typeof interest.name === "string" ? interest.name.trim() : "";
    if (name && name !== interest.name) {
      throw new HttpError(400, "Interest names cannot start or end with a space.");
    }
    if (!name || name.length > MAX_INTEREST_NAME) {
      throw new HttpError(400, `Every planner interest needs a name of up to ${MAX_INTEREST_NAME} characters.`);
    }
    const key = name.toLowerCase();
    if (usedInterestNames.has(key)) throw new HttpError(400, "Planner interests must be unique.");
    usedInterestNames.add(key);
    if (interest.image !== undefined &&
      (typeof interest.image !== "string" || interest.image.length > 4096)) {
      throw new HttpError(400, "Planner interest image must be text of up to 4096 characters.");
    }
  });

  const places = plannerRows(planner, "places", usedIds);
  for (const recommended of packages) {
    if (!Array.isArray(recommended.activities)) continue;
    if (new Set(recommended.activities).size !== recommended.activities.length ||
      resolvePlaceActivityKeys({ planner }, recommended.activities).length !== recommended.activities.length) {
      throw new HttpError(400, "Recommended package contains duplicate or unavailable activities.");
    }
  }
  places.forEach((place) => {
    if (typeof place.interest !== "string") throw new HttpError(400, "Planner place interest must be text.");
    plannerNumber(place.entryCostPerPerson, "Planner place entry cost");
    validatePricing(place.admissionPricing, `${place.name} admission`);
    if (place.durationHours !== undefined &&
      (typeof place.durationHours !== "number" || !(place.durationHours >= 0.5 && place.durationHours <= 12))) {
      throw new HttpError(400, "Planner place duration must be from 0.5 to 12 hours.");
    }
    if (place.description !== undefined && (typeof place.description !== "string" || place.description.length > 500)) {
      throw new HttpError(400, "Planner place description must be text of up to 500 characters.");
    }
    // Optional time-of-day window: bestTimeOfDay is a labelled part of the day, opensAt / closesAt are clock
    // times. (bestTime is the public "best time to visit" season text and is left alone.)
    if (place.bestTimeOfDay !== undefined && place.bestTimeOfDay !== "" &&
      !["Morning", "Afternoon", "Evening", "Night", "Any"].includes(place.bestTimeOfDay)) {
      throw new HttpError(400, "Planner place best time of day must be Morning, Afternoon, Evening, Night or Any.");
    }
    for (const field of ["opensAt", "closesAt"]) {
      if (place[field] !== undefined && place[field] !== "" &&
        (typeof place[field] !== "string" || parseClockMinutes(place[field]) === null)) {
        throw new HttpError(400, `Planner place ${field === "opensAt" ? "opening" : "closing"} time must be a time like 09:00 AM.`);
      }
    }
    if (place.activities !== undefined && (!Array.isArray(place.activities) || place.activities.length > 100)) {
      throw new HttpError(400, `Activities for ${place.name || "a place"} must be a list of up to 100 items.`);
    }
    const activityIds = new Set();
    (place.activities || []).forEach((activity) => {
      if (!activity || typeof activity !== "object" || Array.isArray(activity) ||
        typeof activity.id !== "string" || !activity.id.trim() || typeof activity.name !== "string" || !activity.name.trim()) {
        throw new HttpError(400, `Every activity at ${place.name || "a place"} needs an ID and name.`);
      }
      if (activityIds.has(activity.id)) throw new HttpError(400, `Activity ID "${activity.id}" is repeated at ${place.name}.`);
      activityIds.add(activity.id);
      if (typeof activity.interest !== "string") throw new HttpError(400, `Activity ${activity.name} interest must be text.`);
      plannerNumber(activity.costPerPerson, `Activity ${activity.name} price per person`);
      if (activity.minAge != null && (!Number.isInteger(activity.minAge) || activity.minAge < 0 || activity.minAge > 18)) {
        throw new HttpError(400, `Minimum age for ${activity.name} must be a whole number from 0 to 18.`);
      }
      validatePricing(activity.pricing, activity.name);
      if (activity.admission !== undefined && !["none", "separate", "included"].includes(activity.admission)) {
        throw new HttpError(400, "Choose a valid activity admission option.");
      }
      if (activity.legacyIds !== undefined && (!Array.isArray(activity.legacyIds) || activity.legacyIds.some((id) => typeof id !== "string"))) {
        throw new HttpError(400, `Activity ${activity.name} legacy IDs must be a list of text values.`);
      }
    });
  });

  if (planner.schedule !== undefined) {
    const schedule = planner.schedule;
    if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
      throw new HttpError(400, "Planner schedule must be an object.");
    }
    const range = (value, min, max, label) => {
      if (value !== undefined && (typeof value !== "number" || !(value >= min && value <= max))) {
        throw new HttpError(400, `Planner schedule ${label} must be a number from ${min} to ${max}.`);
      }
    };
    if (schedule.activitiesPerDay !== undefined &&
      (typeof schedule.activitiesPerDay !== "number" || !(schedule.activitiesPerDay >= 1 && schedule.activitiesPerDay <= 4))) {
      throw new HttpError(400, "Planner schedule maximum places per day must be a number from 1 to 4.");
    }
    range(schedule.gapMinutes, 0, 180, "gap");
    range(schedule.defaultDurationHours, 0.5, 12, "default hours");
    range(schedule.timing?.restMinutes, 0, 240, "rest minutes");
    range(schedule.timing?.extraTransferMinutes, 0, 240, "extra transfer minutes");
    range(schedule.timing?.checkOutMinutes, 0, 180, "check-out minutes");
    if (schedule.timing?.allowBeforeCheckIn !== undefined && typeof schedule.timing.allowBeforeCheckIn !== "boolean") {
      throw new HttpError(400, "Planner schedule sightseeing-before-check-in must be true or false.");
    }
    const timeError = scheduleTimeError(schedule);
    if (timeError) throw new HttpError(400, timeError);
    if (schedule.noInterests !== undefined && !["allPlaces", "freeTime"].includes(schedule.noInterests)) {
      throw new HttpError(400, "Planner schedule no-interest option is not supported.");
    }
    for (const field of ["dayTitlePattern"]) {
      if (schedule[field] !== undefined && (typeof schedule[field] !== "string" || schedule[field].length > 80)) {
        throw new HttpError(400, "Planner schedule day title pattern must be text of up to 80 characters.");
      }
    }
    for (const key of ["arrival", "departure", "freeTime"]) {
      const item = schedule[key];
      if (item === undefined) continue;
      if (!item || typeof item !== "object" || Array.isArray(item) ||
        ["title", "text"].some((f) => item[f] !== undefined && (typeof item[f] !== "string" || item[f].length > 200))) {
        throw new HttpError(400, `Planner schedule ${key} must have title and text of up to 200 characters.`);
      }
    }
  }

  if (planner.itinerary !== undefined) {
    if (!Array.isArray(planner.itinerary) || planner.itinerary.length > 60) {
      throw new HttpError(400, "Planner itinerary must be a list of no more than 60 days.");
    }
    planner.itinerary.forEach((day) => {
      if (!day || typeof day !== "object" || !Number.isInteger(day.day) || day.day < 1) {
        throw new HttpError(400, "Every itinerary day needs a day number.");
      }
      if (!Array.isArray(day.activities) || day.activities.length > 20 ||
        day.activities.some((a) => !a || typeof a.title !== "string")) {
        throw new HttpError(400, "Itinerary activities must be a list of up to 20 items with titles.");
      }
    });
  }

  if (planner.enabled === true &&
    (hotels.length < 1 || transport.length < 1 || interests.length < 1)) {
    throw new HttpError(400, "An enabled planner needs at least one hotel, transport option and interest.");
  }
}

// ---- Inline controller logic: destinationController ----
// DESTINATIONS
//   listDestinations   every public page -> the whole list, in order
//   saveDestinations   Admin > Destinations -> replaces the WHOLE list (the admin edits the whole list at once)
export async function listDestinations(req, res) {
  const rows = await Destination.find().sort({ position: 1 });
  const list = [];
  for (const row of rows) {
    const migrated = migratePlannerInventory(migratePlaces(row.data || {}));
    if (JSON.stringify(migrated) !== JSON.stringify(row.data)) {
      row.data = migrated;
      await row.save();
    }
    list.push(migrated);
  }
  res.json(list);
}

export async function saveDestinations(req, res) {
  const list = Array.isArray(req.body)
    ? req.body.map((destination) => markPlacesEditedByAdmin(
      migratePlannerInventory(stripLegacyScheduleTimes(destination))))
    : req.body;
  checkDestinations(list);

  const ids = list.map((destination) => destination.id);

  // 1) delete every destination that is not in the new list
  const operations = [{ deleteMany: { filter: { id: { $nin: ids } } } }];

  // 2) add or replace the ones in the list, remembering their order
  list.forEach((destination, position) => {
    operations.push({
      replaceOne: {
        filter: { id: destination.id },
        replacement: {
          id: destination.id,
          slug: destination.slug,
          published: destination.published !== false,
          position: position,
          data: destination,
        },
        upsert: true,
      },
    });
  });

  await Destination.bulkWrite(operations);
  res.json(list);
}


// ---- Inline controller logic: destinationPageController ----
// DESTINATIONS PAGE CONTENT
//
//   getDestinationsPage          the website      -> { content }
//   getDestinationsPageEditor    Admin > Destinations page -> { content, saved, original }
//   saveDestinationsPage         Admin saves the fields that changed ({ values: { key: value } })
//   commitDestinationsPage       Admin "Save permanently"  ({ keys: [...] })
//   revertDestinationsPage       Admin "Undo all"          ({ keys: [...] })
async function findPage() {
  const page = await DestinationsPageContent.findOne();
  if (!page) {
    throw new HttpError(503, "The Destinations page content is missing from the database. Restart the backend to create the default content.");
  }
  return page;
}

function keysFrom(body) {
  return Array.isArray(body?.keys) ? body.keys.filter((key) => typeof key === "string") : [];
}

export async function getDestinationsPage(req, res) {
  const page = await findPage();
  res.json({ content: page.content });
}

export async function getDestinationsPageEditor(req, res) {
  const page = await findPage();
  res.json({ content: page.content, saved: page.saved, original: page.original, meta: destinationsPageContentMeta });
}

export async function saveDestinationsPage(req, res) {
  const page = await findPage();
  const values = req.body?.values;
  if (!values || typeof values !== "object" || Array.isArray(values)) {
    throw new HttpError(400, "values must be an object.");
  }

  const content = { ...page.content };
  for (const key of Object.keys(values)) {
    if (!(key in page.original)) throw new HttpError(400, 'Unknown field "' + key + '".');
    content[key] = values[key];
  }

  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ ok: true });
}

export async function commitDestinationsPage(req, res) {
  const page = await findPage();
  const saved = { ...page.saved };
  for (const key of keysFrom(req.body)) {
    if (key in page.content) saved[key] = page.content[key];
  }
  page.saved = saved;
  page.markModified("saved");
  await page.save();
  res.json({ saved: page.saved });
}

export async function revertDestinationsPage(req, res) {
  const page = await findPage();
  const content = { ...page.content };
  for (const key of keysFrom(req.body)) {
    if (key in page.saved) content[key] = page.saved[key];
    else if (key in page.original) content[key] = page.original[key];
  }
  page.content = content;
  page.markModified("content");
  await page.save();
  res.json({ content: page.content });
}


const router = Router();

router.get("/", wrap(listDestinations));
router.put("/", adminOnly, wrap(saveDestinations));

router.get("/page", wrap(getDestinationsPage));
router.get("/page/editor", adminOnly, wrap(getDestinationsPageEditor));
router.put("/page", adminOnly, wrap(saveDestinationsPage));
router.post("/page/commit", adminOnly, wrap(commitDestinationsPage));
router.post("/page/revert", adminOnly, wrap(revertDestinationsPage));

export default router;
