// siteSettings.js — the public site's copy of the saved Settings document.
// Admin > Settings saves site name, contact details and currency. Public pages
// read them from here so the same values are used everywhere.
// One shared store: components subscribe, plain formatters read the current value.
import { API_MODE, api } from "./api.js";

const SETTINGS_KEY = "adminSettings";

// Local mode: the same place adminService keeps its settings.
const savedLocally = () => {
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const SITE_SETTINGS_DEFAULTS = {
  siteName: "Travel Explorer",
  email: "",
  phone: "",
  currency: "INR",
};

const CURRENCY_SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

let current = { ...SITE_SETTINGS_DEFAULTS };
let loaded = false;
let version = 0;
let pending = null;
const listeners = new Set();

const emit = () => {
  version += 1;
  listeners.forEach((fn) => fn());
};

export const getSiteSettings = () => current;
export const getSiteSettingsVersion = () => version;
export const hasSiteSettings = () => loaded;

export const subscribeSiteSettings = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// Called at start-up, and by the admin save so an open public page updates at once.
export const setSiteSettings = (values) => {
  current = { ...current, ...(values || {}) };
  loaded = true;
  emit();
};

export function loadSiteSettings() {
  if (pending) return pending;
  pending = (async () => {
    try {
      // BACKEND CALL: GET /api/settings  -> server/routes/settingsRoutes.js
      const saved = API_MODE ? await api("/settings") : savedLocally();
      setSiteSettings(saved);
    } catch {
      // Keep the defaults. Pages already show a warning when live data fails.
      loaded = true;
    }
    return current;
  })().finally(() => { pending = null; });
  return pending;
}

export const currencyCode = () => current.currency || "INR";

export const currencySymbol = () => CURRENCY_SYMBOLS[currencyCode()] || currencyCode();

// "1,250" with the saved currency symbol in front, e.g. "₹1,250" or "$1,250".
export const formatSiteMoney = (value) =>
  `${currencySymbol()}${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
