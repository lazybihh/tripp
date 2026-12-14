export const MEALS = ["Breakfast", "Lunch", "Dinner"];
export const DIETS = { veg: "Veg", nonveg: "Non-veg", both: "Both" };

export function toggleMeal(menu, ids, item) {
  if (ids.includes(item.id)) return ids.filter(id => id !== item.id);
  const group = menu.filter(option => option.category === item.category);
  const keep = group.some(option => option.diet === "both")
    ? ids.filter(id => !group.some(option => option.id === id)) : ids;
  return [...keep, item.id];
}

// Legacy menus can still sell two separate portions. Never stack a combo with either portion.
export function hasMealConflict(menu, ids) {
  return menu.some(item => item.diet === "both" && ids.includes(item.id) &&
    menu.some(other => other.category === item.category && other.id !== item.id && ids.includes(other.id)));
}

export function validMealOptions(options) {
  const record = value => value && typeof value === "object" && !Array.isArray(value);
  return record(options) && Object.entries(options).every(([meal, rates]) =>
    MEALS.includes(meal) && record(rates) && Object.keys(rates).length > 0 &&
    Object.entries(rates).every(([diet, price]) =>
      Object.hasOwn(DIETS, diet) && Number.isFinite(price) && price >= 0 && price <= Number.MAX_SAFE_INTEGER / 100 && Number(price.toFixed(2)) === price));
}

export function mealOptions(hotel) {
  return MEALS.flatMap(category => Object.entries(DIETS).flatMap(([diet, label]) => {
    const price = hotel?.meals?.[category]?.[diet];
    if (price == null) return [];
    return [{
      id: hotel.id + "-" + category.toLowerCase() + "-" + diet,
      category, diet, name: category + " · " + label, mode: "optional", pricePerPersonPerDay: price,
    }];
  }));
}

export function selectedMeals(hotel, ids) {
  const menu = mealOptions(hotel);
  return [...new Set(ids.flatMap(id => {
    const legacy = Object.keys(DIETS).find(diet => id === hotel.id + "-" + diet);
    return legacy ? menu.filter(item => item.diet === legacy).map(item => item.id) : [id];
  }))];
}

export function mealLabel(hotel, ids) {
  const names = [...new Set(mealOptions(hotel).filter(item => !ids || ids.includes(item.id)).map(item => item.category))];
  return names.join(", ") || "Room only";
}
