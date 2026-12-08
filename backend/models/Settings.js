// The site settings (Admin > Settings). There is only ever ONE settings record.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";
import { DEFAULT_PLANNER_RULES } from "../../shared/planner/defaultPlannerRules.js";

const settingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    currency: { type: String, default: "INR" },
    notifications: { type: Boolean, default: true },
    bookingAlerts: { type: Boolean, default: true },
    reviewAlerts: { type: Boolean, default: true },
    advancePercent: { type: Number, min: 1, max: 100, default: undefined }, // share paid up front; empty = use ADVANCE_PERCENT from .env
    plannerRules: { type: mongoose.Schema.Types.Mixed, default: undefined }, // validated by utils/plannerRules.js
  },
  { ...schemaOptions, minimize: false }
);

const Settings = mongoose.model("Settings", settingsSchema);

export default Settings;

// ---------- DEFAULT SETTINGS ----------
// Saved by config/defaultData.js only when there is no settings record yet. An existing record is never touched.
// plannerRules is the ONE copy of the planner's built-in rules, in shared/planner/defaultPlannerRules.js.
// The backend and the frontend both import it; `npm test` checks the stored default did not change.
export const defaultSettings = {
  "siteName": "Travel Explorer",
  "email": "tannu@gmail.com",
  "phone": "+91 9817339938",
  "currency": "INR",
  "notifications": true,
  "bookingAlerts": true,
  "reviewAlerts": true,
  "plannerRules": DEFAULT_PLANNER_RULES
};
