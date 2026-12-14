// Hotel amenities are kept apart from meals. Meals belong to the saved meal configuration
// (`hotel.meals`), which the Stays editor and the planner price use. Old sample hotels also
// listed meals in `inclusions`; those entries are removed so a card shows each meal once.
const MEAL_WORDS = /breakfast|lunch|dinner|supper|meal|meal plan|half[\s-]?board|full[\s-]?board|board|buffet|thali/i;

export const isMealInclusion = (text) => MEAL_WORDS.test(String(text || ""));

export const amenityInclusions = (hotel) =>
  (Array.isArray(hotel?.inclusions) ? hotel.inclusions : []).filter((item) => !isMealInclusion(item));

// One short line for a hotel card. It separates meals that are part of the room rate from
// meals the traveller can buy, and says "Room only" when the hotel sells no meals.
export function mealSummary(hotel) {
  const menu = Array.isArray(hotel?.meals)
    ? []
    : Object.entries(hotel?.meals || {}).flatMap(([meal, rates]) =>
        Object.entries(rates || {}).map(([diet, price]) => ({ category: meal, diet, price: Number(price) || 0 })));
  if (!menu.length) return { text: "Room only", kind: "none", included: [], optional: [] };
  const byMeal = new Map();
  menu.forEach((item) => {
    byMeal.set(item.category, [...(byMeal.get(item.category) || []), item.price]);
  });
  const order = ["Breakfast", "Lunch", "Dinner"];
  const rows = [...byMeal.entries()].sort((first, second) =>
    (order.indexOf(first[0]) + 1 || 99) - (order.indexOf(second[0]) + 1 || 99));
  const included = rows.filter(([, prices]) => prices.every((price) => price === 0)).map(([meal]) => meal);
  const optional = rows.filter(([, prices]) => prices.some((price) => price > 0)).map(([meal]) => meal);
  const parts = [];
  if (included.length) parts.push(`Included: ${included.join(", ")}`);
  if (optional.length) parts.push(`Optional: ${optional.join(", ")}`);
  return { text: parts.join(" · "), kind: optional.length ? "optional" : "included", included, optional };
}

// Remove meal text from an inclusions list. Returns the same array when nothing changed.
export function cleanInclusions(inclusions) {
  if (!Array.isArray(inclusions)) return inclusions;
  const next = inclusions.filter((item) => !isMealInclusion(item));
  return next.length === inclusions.length ? inclusions : next;
}
