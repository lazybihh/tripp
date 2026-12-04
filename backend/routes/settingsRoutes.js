// SITE SETTINGS             mounted at /api/settings
//
//   GET /api/settings    the website -> site name, contact email/phone, currency, plannerRules...
//   PUT /api/settings    Admin > Settings / Trip planner rules -> save (plannerRules are validated)
//
// React side: frontend/src/services/adminService.js
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Settings from "../models/Settings.js";
import { pick } from "../utils/validate.js";
import { validatePlannerRules } from "../utils/plannerRules.js";



// ---- Inline controller logic: settingsController ----
// SITE SETTINGS (site name, contact email/phone, currency, alerts, and the trip-planner rules)
// the only settings that can be saved
const SETTING_FIELDS = ["siteName", "email", "phone", "currency", "notifications", "bookingAlerts", "reviewAlerts", "advancePercent", "plannerRules"];

export async function getSettings(req, res) {
  const settings = await Settings.findOne();
  res.json(settings || {});
}

export async function saveSettings(req, res) {
  const changes = pick(req.body, SETTING_FIELDS);
  if ("plannerRules" in changes) changes.plannerRules = validatePlannerRules(changes.plannerRules);
  const update = { $set: changes };
  if ("advancePercent" in changes) {
    // empty means "use ADVANCE_PERCENT from .env" again
    if (changes.advancePercent === "" || changes.advancePercent === null) {
      delete changes.advancePercent;
      update.$unset = { advancePercent: 1 };
    } else {
      const percent = Number(changes.advancePercent);
      if (!Number.isFinite(percent)) throw new HttpError(400, "Advance percent must be a number.");
      changes.advancePercent = Math.min(100, Math.max(1, Math.round(percent)));
    }
  }
  const settings = await Settings.findOneAndUpdate({}, update, { upsert: true, new: true, runValidators: true });
  res.json(settings);
}


const router = Router();

router.get("/", wrap(getSettings));
router.put("/", adminOnly, wrap(saveSettings));

export default router;
