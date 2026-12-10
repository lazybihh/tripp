import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { MEAL_PLANS, DEFAULT_MEALS_COVERED } from "./constants.js";
import { optionalNumber } from "../migratePlaces.js";
import { withDefaults } from "./ruleMerge.js";

export const mealPlanOf = (hotel) =>
  MEAL_PLANS.includes(hotel?.mealPlan) ? hotel.mealPlan : "Room only";

export const mealsCoveredOf = (hotel) => {
  const saved = typeof hotel?.mealsCovered === "string" ? hotel.mealsCovered.trim() : "";
  return saved || DEFAULT_MEALS_COVERED[mealPlanOf(hotel)] || "";
};

export const isNonVegText = (text) =>
  /non[\s-]?veg|chicken|mutton|fish|egg|meat|seafood|prawn/.test(text);

export const isVegText = (text) => !isNonVegText(text) && /veg|vegetarian/.test(text);

export const MEAL_PLAN_FOOD = {
  Breakfast: /breakfast|morning/,
  "Half board": /breakfast|morning|dinner|supper|evening/,
  "Full board": /breakfast|morning|lunch|afternoon|dinner|supper|evening/,
};


export const foodItemText = (item) => `${item?.name || ""} ${item?.category || ""}`.toLowerCase();

export function legacyFoodItemsForPlan(hotel) {
  const menu = Array.isArray(hotel?.foodMenu) ? hotel.foodMenu : [];
  if (!menu.length) return [];
  const keyword = MEAL_PLAN_FOOD[mealPlanOf(hotel)];
  const relevant = keyword ? menu.filter((item) => keyword.test(foodItemText(item))) : [];
  return relevant.length ? relevant : menu;
}

export function legacyMealPrice(hotel, diet) {
  const match = legacyFoodItemsForPlan(hotel).find((item) =>
    diet === "nonVeg" ? isNonVegText(foodItemText(item)) : isVegText(foodItemText(item)));
  return optionalNumber(match?.pricePerPersonPerDay);
}

export function defaultMealPrice(plan, diet, rules = DEFAULT_PLANNER_RULES) {
  const prices = withDefaults(rules).mealPrices?.[plan];
  if (!prices) return undefined;
  return optionalNumber(diet === "nonveg" ? prices.nonVeg : prices.veg);
}

export function resolveMealPrices(hotel, rules = DEFAULT_PLANNER_RULES) {
  const plan = mealPlanOf(hotel);
  if (plan === "Room only") return null;
  // The hotel's own price, then its legacy menu price, then the global default.
  // A blank field means "use the default"; an explicit 0 (free or included) is respected.
  const priceFor = (field, diet, legacyDiet) => {
    const own = optionalNumber(hotel?.[field]);
    if (own !== undefined) return own;
    const legacy = legacyMealPrice(hotel, legacyDiet);
    if (legacy !== undefined) return legacy;
    return defaultMealPrice(plan, diet, rules) ?? 0;
  };
  return {
    veg: Math.max(0, priceFor("vegPricePerPersonPerDay", "veg", "veg")),
    nonVeg: Math.max(0, priceFor("nonVegPricePerPersonPerDay", "nonveg", "nonVeg")),
  };
}

export function hotelMealMenu(hotel, rules = DEFAULT_PLANNER_RULES) {
  const prices = resolveMealPrices(hotel, rules);
  if (!prices || !hotel?.id) return [];
  const base = String(hotel.id);
  return [
    { id: `${base}-veg`, name: "Veg", category: "Diet", mode: "pick-one", diet: "veg", pricePerPersonPerDay: prices.veg },
    { id: `${base}-nonveg`, name: "Non-veg", category: "Diet", mode: "pick-one", diet: "nonveg", pricePerPersonPerDay: prices.nonVeg },
  ];
}

export function dietForFoodSelections(hotel, foodSelections = []) {
  const menu = hotelMealMenu(hotel);
  return menu.find((item) => item.diet === "nonveg" && foodSelections.includes(item.id))
    ? "nonveg"
    : "veg";
}

export function effectiveFoodSelections(menu, selectedIds) {
  const ids = Array.isArray(selectedIds) ? selectedIds : [];
  const valid = ids.filter((id) => menu.some((item) => item.id === id));
  if (valid.length) return new Set(valid);
  const fallback = menu.find((item) => item.diet === "veg") || menu[0];
  return new Set(fallback ? [fallback.id] : []);
}
