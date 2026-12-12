// useSiteSettings — React view of the saved Settings (site name, contact, currency).
// Loads the settings once and re-renders the caller when they change.
import { useEffect, useSyncExternalStore } from "react";
import {
  getSiteSettings,
  getSiteSettingsVersion,
  hasSiteSettings,
  loadSiteSettings,
  subscribeSiteSettings,
} from "../services/siteSettings.js";

export function useSiteSettings() {
  useEffect(() => {
    if (!hasSiteSettings()) loadSiteSettings();
  }, []);

  useSyncExternalStore(subscribeSiteSettings, getSiteSettingsVersion);
  return getSiteSettings();
}
