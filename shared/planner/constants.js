// Planner constants used by both the backend and the frontend. Keep values identical to the
// pre-move literals; `npm test` records their outputs in plannerGolden.json.
import { DEFAULT_PLANNER_RULES } from "./defaultPlannerRules.js";

export const PROPERTY_TYPES = ["Hotel", "Hostel", "Resort", "Villa"];
export const TRANSPORT_MODES = ["Flight", "Train", "Bus", "Car", "Bike", "Local"];

export const MEAL_PLANS = ["Room only", "Breakfast", "Half board", "Full board"];
export const DEFAULT_MEALS_COVERED = {
  "Room only": "",
  Breakfast: "Breakfast",
  "Half board": "Breakfast and dinner",
  "Full board": "Breakfast, lunch and dinner",
};
export const DEFAULT_MEAL_PRICES = {
  Breakfast: { veg: 150, nonVeg: 250 },
  "Half board": { veg: 450, nonVeg: 650 },
  "Full board": { veg: 750, nonVeg: 1000 },
};

export const MAX_CUSTOM_TRIP_DAYS = 365;
export const MAX_CUSTOM_TRAVELLERS = 100;

// Transfer and safety minutes per transport mode, taken from the shared rules object.
export const DEFAULT_TRANSPORT_BUFFERS = DEFAULT_PLANNER_RULES.transportBuffers;
