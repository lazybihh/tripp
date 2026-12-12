export const finite = (value) => typeof value === "number" && Number.isFinite(value);

export function localDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const parseStayStars = (stay) => {
  const match = /^([1-5])\s*star$/i.exec(String(stay || "").trim());
  return match ? Number(match[1]) : null;
};

export function hotelStars(hotel) {
  const stars = Number(hotel?.stars);
  if (Number.isInteger(stars) && stars >= 1 && stars <= 5) return stars;
  const rating = Number(hotel?.rating);
  if (Number.isFinite(rating) && rating > 0) return Math.min(5, Math.max(1, Math.round(rating)));
  return 3;
}

export function hotelMatchesStay(hotel, stay) {
  const wanted = parseStayStars(stay);
  if (wanted !== null) return hotelStars(hotel) === wanted;
  return hotel?.type === stay;
}

import { optionalNumber } from "../migratePlaces.js";

export function transportOptions(item) {
  const classes = Array.isArray(item?.classes) ? item.classes : [];
  if (!classes.length) return [{ ...item, itemId: item?.id, classId: "", className: "" }];
  return classes.map((cls) => ({
    ...item,
    itemId: item.id,
    classId: cls.id,
    className: cls.name,
    price: cls.price,
    pricing: cls.pricing ?? item.pricing,
    returnPricing: cls.returnPricing ?? item.returnPricing,
    priceType: cls.priceType || item.priceType,
    returnPrice: optionalNumber(cls.returnPrice),
  }));
}

export const transportOptionKey = (option) => `${option.itemId}::${option.classId || ""}`;

export function transportForPickup(transports = [], pickupCityId = "", ownTransport = false) {
  const list = (Array.isArray(transports) ? transports : []).filter((item) => item && item.active !== false);
  if (ownTransport) return list.filter((item) => !item.pickupId);
  if (!pickupCityId) return list;
  return list.filter((item) => !item.pickupId || item.pickupId === pickupCityId);
}

export const plannerFor = (destination) => destination?.planner || {};

export function isPlannable(destination) {
  return Boolean(destination && destination.published !== false && plannerFor(destination).enabled === true);
}
