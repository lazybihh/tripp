// The site settings (Admin > Settings). There is only ever ONE settings record.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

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
// plannerRules is the ONE backend copy of the planner's built-in rules; utils/plannerRules.js uses it too.
// (The frontend keeps its own copy in plannerService.js; `npm test` checks the two still match.)
export const defaultSettings = {
  "siteName": "Travel Explorer",
  "email": "tannu@gmail.com",
  "phone": "+91 9817339938",
  "currency": "INR",
  "notifications": true,
  "bookingAlerts": true,
  "reviewAlerts": true,
  "plannerRules": {
    "budgetTiers": [
      {
        "label": "Under ₹10,000",
        "min": 0,
        "max": 10000
      },
      {
        "label": "₹10,000 – ₹25,000",
        "min": 10000,
        "max": 25000
      },
      {
        "label": "₹25,000 – ₹50,000",
        "min": 25000,
        "max": 50000
      },
      {
        "label": "₹50,000 – ₹1,00,000",
        "min": 50000,
        "max": 100000
      },
      {
        "label": "₹1,00,000 – ₹2,00,000",
        "min": 100000,
        "max": 200000
      },
      {
        "label": "₹2,00,000+",
        "min": 200000,
        "max": null
      }
    ],
    "foodPerPersonPerDay": 600,
    "mealPrices": {
      "Breakfast": { "veg": 150, "nonVeg": 250 },
      "Half board": { "veg": 450, "nonVeg": 650 },
      "Full board": { "veg": 750, "nonVeg": 1000 }
    },
    "minDaysAhead": 2,
    "maxAdvanceDays": 730,
    "maxTravellers": 10,
    "transportBuffers": {
      "Flight": { "toHotel": 60, "toStation": 90, "safety": 90 },
      "Train": { "toHotel": 30, "toStation": 30, "safety": 45 },
      "Bus": { "toHotel": 20, "toStation": 20, "safety": 30 },
      "Car": { "toHotel": 30, "toStation": 20, "safety": 30 },
      "Bike": { "toHotel": 15, "toStation": 15, "safety": 20 },
      "Local": { "toHotel": 15, "toStation": 15, "safety": 15 },
      "Other": { "toHotel": 45, "toStation": 45, "safety": 45 }
    },
    "timeSlots": [
      {
        "id": "morning",
        "label": "Morning",
        "startHour": 8,
        "enabled": true,
        "day1Mode": "activities",
        "day1Start": "03:00 PM",
        "arrivesAt": "02:00 PM"
      },
      {
        "id": "afternoon",
        "label": "Afternoon",
        "startHour": 13,
        "enabled": true,
        "day1Mode": "checkInOnly",
        "day1Start": "10:00 AM",
        "arrivesAt": "05:00 PM"
      },
      {
        "id": "evening",
        "label": "Evening",
        "startHour": 18,
        "enabled": true,
        "day1Mode": "checkInOnly",
        "day1Start": "10:00 AM",
        "arrivesAt": "09:00 PM"
      },
      {
        "id": "night",
        "label": "Night",
        "startHour": 21,
        "enabled": true,
        "day1Mode": "activities",
        "day1Start": "10:00 AM",
        "arrivesAt": "07:00 AM"
      }
    ],
    "travelTypes": [
      {
        "name": "Solo",
        "allowsKids": false,
        "minAdults": 1,
        "maxAdults": 1
      },
      {
        "name": "Couple",
        "allowsKids": false,
        "minAdults": 2,
        "maxAdults": 6
      },
      {
        "name": "Family",
        "allowsKids": true,
        "minAdults": 1,
        "maxAdults": 10
      },
      {
        "name": "Friends",
        "allowsKids": true,
        "minAdults": 1,
        "maxAdults": 10
      }
    ],
    "maxKids": 6,
    "kidAgeBands": [
      {
        "label": "Under 5",
        "minAge": 0,
        "maxAge": 4,
        "factor": 0
      },
      {
        "label": "5 to 11",
        "minAge": 5,
        "maxAge": 11,
        "factor": 0.5
      },
      {
        "label": "12 to 17",
        "minAge": 12,
        "maxAge": 17,
        "factor": 0.75
      }
    ],
    "plannerMessages": {
      "kidsType": "Kids can travel with Family or Friends.",
      "typeSwitch": "Travel type changed to Family so kids can travel.",
      "overBudget": "This trip does not fit the selected budget. Choose a lower-cost stay or transport, or select a higher budget."
    },
    "pickupCities": [
      { "id": "delhi", "name": "Delhi", "state": "Delhi" },
      { "id": "mumbai", "name": "Mumbai", "state": "Maharashtra" },
      { "id": "bengaluru", "name": "Bengaluru", "state": "Karnataka" },
      { "id": "chennai", "name": "Chennai", "state": "Tamil Nadu" },
      { "id": "hyderabad", "name": "Hyderabad", "state": "Telangana" },
      { "id": "kolkata", "name": "Kolkata", "state": "West Bengal" },
      { "id": "pune", "name": "Pune", "state": "Maharashtra" },
      { "id": "ahmedabad", "name": "Ahmedabad", "state": "Gujarat" },
      { "id": "jaipur", "name": "Jaipur", "state": "Rajasthan" },
      { "id": "chandigarh", "name": "Chandigarh", "state": "Chandigarh" }
    ],
    "pickupEditDaysBefore": 2
  }
};
