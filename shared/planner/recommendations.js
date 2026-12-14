import { resolvePlaceActivityKeys } from "../migratePlaces.js";
import { transportOptions, transportOptionKey } from "./basics.js";

export function recommendations(planner) {
  return planner?.recommendedPackages ?? (planner?.recommendedPackage ? [planner.recommendedPackage] : []);
}

const starters = {
  goa: ["pune", "delhi", "mumbai"],
  manali: ["delhi", "chandigarh", "jaipur"],
  kerala: ["bengaluru", "mumbai", "chennai"],
};

// Existing lists, including an intentionally empty one, belong to the admin.
export function seedRecommendations(destination, offline = false) {
  const { id, planner } = destination;
  if (!Object.hasOwn(starters, id) || !planner || planner.recommendedPackages !== undefined) return destination;
  const transport = [...(planner.transport || [])];
  function addRoute(city, mode, price) {
    if (transport.some(t => t.pickupId === city)) return;
    transport.push({
      id: "transport-" + id + "-" + city, pickupId: city, mode, active: true,
      name: mode + " from " + city[0].toUpperCase() + city.slice(1),
      price, returnPrice: price, priceType: "perPerson", pickupType: "none", pickupPoints: [],
    });
  }
  if (offline && id === "manali") {
    addRoute("delhi", "Bus", 1400);
    addRoute("chandigarh", "Bus", 1100);
  }
  if (offline && id === "kerala") {
    addRoute("bengaluru", "Bus", 1200);
    addRoute("mumbai", "Flight", 4800);
    addRoute("chennai", "Flight", 3600);
  }
  if (id === "manali") addRoute("jaipur", "Bus", 1850);
  const routes = transport.filter(t => t.active !== false).flatMap(transportOptions);
  const packages = recommendations(planner).map(item => ({
    ...item, pickupCityId: item.pickupCityId || routes.find(t => transportOptionKey(t) === item.transportOption)?.pickupId || "",
  }));
  starters[id].forEach((pickupCityId, index) => {
    if (packages.some(item => item.pickupCityId === pickupCityId)) return;
    const route = routes.find(t => t.pickupId === pickupCityId && (!t.direction || t.direction === "both"));
    const hotel = planner.hotels?.[index] || planner.hotels?.[0];
    // The sample package includes the vegetarian meal for each meal the hotel offers.
    const foodSelections = Object.keys(hotel?.meals || {})
      .filter(meal => Number(hotel.meals?.[meal]?.veg) >= 0)
      .map(meal => `${hotel.id}-${meal.toLowerCase()}-veg`);
    const available = (planner.places || []).filter(place => place.activities?.length);
    const places = available.slice(index, index + 3);
    if (!route || !hotel || !places.length) return;
    const transportOption = transportOptionKey(route);
    packages.push({
      pickupCityId,       hotelId: hotel.id, transportOption, returnTransportOption: transportOption,
      ...(foodSelections.length ? { foodSelections } : {}),
      days: Math.min(planner.maxDays || 15, Math.max(planner.minDays || 1, [3, 4, 5][index])),
      activities: places.map(p => p.id + ":" + p.activities[0].id),
      interests: [...new Set(places.map(p => p.interest).filter(Boolean))],
    });
  });
  return { ...destination, planner: { ...planner, transport, recommendedPackages: packages, recommendedPackage: packages[0] } };
}

// Old gallery IDs can survive in saved routes after a place becomes visit-only.
export function normalizeRecommendationPlaces(planner) {
  if (!planner?.recommendedPackages?.length) return planner;
  const recommendedPackages = planner.recommendedPackages.map(item => {
    if (!item.activities?.some(key => key.includes(":"))) return item;
    const activities = item.activities.map(key => {
      const [placeId, activityId] = key.split(":");
      if (!activityId) return key;
      const [id] = resolvePlaceActivityKeys({ planner }, [placeId]);
      const place = planner.places?.find(p => p.id === id);
      if (!place) return key;
      if (!place.activities?.length) return id;
      return place.activities.some(a => a.id === activityId) ? id + ":" + activityId : key;
    });
    return { ...item, activities: [...new Set(activities)] };
  });
  return { ...planner, recommendedPackages, recommendedPackage: recommendedPackages[0] };
}
