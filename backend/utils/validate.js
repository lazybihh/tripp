// Small checks used by the routes. Each one throws an HttpError if the value is bad.
import { HttpError } from "../middleware/errors.js";

export function isEmail(value) {
  if (typeof value !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// Makes sure there is some text, not too long. Returns the cleaned text.
//   const name = requireText(req.body.name, "Name", { max: 80 });
export function requireText(value, label, { min = 1, max = 2000 } = {}) {
  const text = String(value ?? "").trim();
  if (text.length < min) throw new HttpError(400, label + " is required.");
  if (text.length > max) throw new HttpError(400, label + " is too long.");
  return text;
}

// Rating must be a whole number from 1 to 5
export function requireRating(value) {
  const rating = Number(value);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, "Rating must be 1 to 5.");
  }
  return rating;
}

export function checkPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new HttpError(400, "Password must be at least 8 characters.");
  }
  if (password.length > 128) {
    throw new HttpError(400, "Password is too long.");
  }
}

// Copies only the listed fields from an object (so nobody can sneak in extra fields).
//   pick({ a: 1, b: 2 }, ["a"])  ->  { a: 1 }
export function pick(source, fields) {
  return Object.fromEntries(fields.filter((field) => source && field in source).map((field) => [field, source[field]]));
}

const PHONE_REGEX = /^[+\d][\d\s()-]{6,20}$/;

export function validatePickup(pickup, rules = {}, { requireAddress = false, requireCity = false } = {}) {
  if (!pickup || typeof pickup !== "object" || Array.isArray(pickup)) {
    throw new HttpError(400, "Pickup details must be an object.");
  }
  const ownTransport = Boolean(pickup.ownTransport);
  const cityId = String(pickup.cityId ?? "").trim();
  const cities = Array.isArray(rules?.pickupCities) ? rules.pickupCities : [];
  let cityName = String(pickup.cityName ?? "").trim();

  if (!ownTransport) {
    if (requireCity && !cityId) {
      throw new HttpError(400, "Choose a pickup city.");
    }
    if (cityId) {
      const match = cities.find((city) => city.id === cityId);
      if (!match) {
        throw new HttpError(400, "Choose a valid pickup city.");
      }
      cityName = match.name;
    }
  }

  const addr = pickup.address && typeof pickup.address === "object" && !Array.isArray(pickup.address) ? pickup.address : {};
  const line = String(addr.line ?? "").trim();
  const landmark = String(addr.landmark ?? "").trim();
  const pincode = String(addr.pincode ?? "").trim();
  const contactPhone = String(pickup.contactPhone ?? "").trim();
  const pointId = String(pickup.pointId ?? "").trim().slice(0, 120);

  if (requireAddress && !ownTransport) {
    requireText(line, "Pickup address line", { min: 10, max: 200 });
    if (landmark.length > 100) {
      throw new HttpError(400, "Pickup landmark is too long.");
    }
    if (!/^\d{6}$/.test(pincode)) {
      throw new HttpError(400, "Pickup PIN code must be 6 digits.");
    }
    if (!PHONE_REGEX.test(contactPhone)) {
      throw new HttpError(400, "Enter a valid pickup contact phone number.");
    }
  } else {
    if (line.length > 200) throw new HttpError(400, "Pickup address line is too long.");
    if (landmark.length > 100) throw new HttpError(400, "Pickup landmark is too long.");
    if (pincode && !/^\d{6}$/.test(pincode)) throw new HttpError(400, "Pickup PIN code must be 6 digits.");
    if (contactPhone && !PHONE_REGEX.test(contactPhone)) throw new HttpError(400, "Enter a valid pickup contact phone number.");
  }

  return {
    ownTransport,
    cityId: ownTransport ? "" : cityId,
    cityName: ownTransport ? "" : cityName,
    address: { line, landmark, pincode },
    pointId,
    contactPhone,
  };
}
