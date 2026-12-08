import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";
import { localDateString } from "./basics.js";
import { withDefaults } from "./ruleMerge.js";

export function getMinDate(rules = DEFAULT_PLANNER_RULES) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + withDefaults(rules).minDaysAhead);
  return localDateString(date);
}

export function getMaxDate(rules = DEFAULT_PLANNER_RULES) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + withDefaults(rules).maxAdvanceDays);
  return localDateString(date);
}
