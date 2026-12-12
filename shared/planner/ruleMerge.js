import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { MEAL_PLANS, DEFAULT_MEAL_PRICES, DEFAULT_TRANSPORT_BUFFERS } from "./constants.js";
import { optionalNumber } from "../migratePlaces.js";

export function mergeTransportBuffers(saved) {
  return Object.fromEntries(Object.entries(DEFAULT_TRANSPORT_BUFFERS).map(([mode, defaults]) => {
    const row = saved?.[mode] || {};
    const pick = (key) => (Number.isFinite(Number(row[key])) && Number(row[key]) >= 0
      ? Math.round(Number(row[key])) : defaults[key]);
    return [mode, { toHotel: pick("toHotel"), toStation: pick("toStation"), safety: pick("safety") }];
  }));
}

export function transportBuffersFor(mode, rules) {
  const buffers = mergeTransportBuffers(rules?.transportBuffers);
  return buffers[mode] || buffers.Other;
}

export function withDefaults(rules = {}) {
  // Fields from old saved settings (time slots, food per day) are ignored on read
  // and dropped the next time the rules are saved.
  const { timeSlots, foodPerPersonPerDay, ...saved } = rules || {};
  void timeSlots;
  void foodPerPersonPerDay;
  return {
    ...DEFAULT_PLANNER_RULES,
    ...saved,
    budgetTiers: Array.isArray(rules?.budgetTiers)
      ? rules.budgetTiers.map((tier) => ({ ...tier }))
      : DEFAULT_PLANNER_RULES.budgetTiers.map((tier) => ({ ...tier })),
    travelTypes: Array.isArray(rules?.travelTypes)
      ? rules.travelTypes.map((type) => {
          const defaults = DEFAULT_PLANNER_RULES.travelTypes.find((item) => item.name === type.name) || {};
          const isLegacyCoupleDefault = type.name === "Couple" &&
            Number(type.minAdults) === 2 && Number(type.maxAdults) === 2;
          return {
            ...defaults,
            ...type,
            ...(isLegacyCoupleDefault ? { maxAdults: defaults.maxAdults } : {}),
          };
        })
      : DEFAULT_PLANNER_RULES.travelTypes.map((type) => ({ ...type })),
    kidAgeBands: Array.isArray(rules?.kidAgeBands)
      ? rules.kidAgeBands.map((band, index) => ({
          ...(DEFAULT_PLANNER_RULES.kidAgeBands[index] || {}),
          ...band,
        }))
      : DEFAULT_PLANNER_RULES.kidAgeBands.map((band) => ({ ...band })),
    plannerMessages: {
      ...DEFAULT_PLANNER_RULES.plannerMessages,
      ...(rules?.plannerMessages || {}),
    },
    transportBuffers: mergeTransportBuffers(rules?.transportBuffers),
    dayTimes: {
      ...DEFAULT_PLANNER_RULES.dayTimes,
      ...(rules?.dayTimes || {}),
    },
    mealPrices: MEAL_PLANS.filter((plan) => plan !== "Room only").reduce((prices, plan) => {
      const saved = rules?.mealPrices?.[plan] || {};
      const defaults = DEFAULT_MEAL_PRICES[plan] || { veg: 0, nonVeg: 0 };
      prices[plan] = {
        veg: Math.max(0, optionalNumber(saved.veg) ?? defaults.veg),
        nonVeg: Math.max(0, optionalNumber(saved.nonVeg) ?? defaults.nonVeg),
      };
      return prices;
    }, {}),
    pickupCities: Array.isArray(rules?.pickupCities)
      ? rules.pickupCities
          .filter((city) => city && typeof city.id === "string" && city.id.trim() && typeof city.name === "string" && city.name.trim())
          .map((city) => ({
            id: city.id.trim(),
            name: city.name.trim(),
            state: typeof city.state === "string" ? city.state.trim() : "",
          }))
      : DEFAULT_PLANNER_RULES.pickupCities.map((city) => ({ ...city })),
    pickupEditDaysBefore: Number.isInteger(Number(rules?.pickupEditDaysBefore)) && Number(rules.pickupEditDaysBefore) >= 0
      ? Number(rules.pickupEditDaysBefore)
      : DEFAULT_PLANNER_RULES.pickupEditDaysBefore,
  };
}

export const tierFor = (label, rules) => withDefaults(rules).budgetTiers.find((tier) => tier.label === label);

export const capValue = (tier) => tier?.max == null ? Infinity : Number(tier.max);
