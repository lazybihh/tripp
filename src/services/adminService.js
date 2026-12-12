// Purpose: Admin-only operations - site settings and dashboard statistics.
import { storage } from "./storage";
import { setSiteSettings } from "./siteSettings";
import { API_MODE, api } from "./api";
import { mergePlannerRules } from "./plannerService.js";
import { bookingsService } from "./bookingService";
import { customersService } from "./customerService";
import { reviewsService } from "./reviewService";
import { messagesService } from "./contactService";
import { tripsService } from "./tripService";
import destinationService from "./destinationService";
/* ---------------------------------------------------------
   SETTINGS   single document
--------------------------------------------------------- */
const SETTINGS_KEY = "adminSettings";
export const DEFAULT_SETTINGS = {
  siteName: "Travel Explorer",
  email: "tannu@gmail.com",
  phone: "+91 9817339938",
  currency: "INR",
  notifications: true,
  bookingAlerts: true,
  reviewAlerts: true,
  plannerRules: {
    ...mergePlannerRules(),
  },
};

const listeners = new Set();

export const settingsService = {
  async get() {
    // BACKEND CALL: GET /api/settings  -> server/routes/settings.js
    const saved = API_MODE ? await api("/settings") : storage.getJSON(SETTINGS_KEY, {});
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      plannerRules: mergePlannerRules(saved?.plannerRules),
    };
  },
  async save(values) {
    if (API_MODE) {
      // BACKEND CALL: PUT /api/settings  -> server/routes/settings.js
      const saved = await api("/settings", { method: "PUT", body: values });
      const next = { ...DEFAULT_SETTINGS, ...saved, plannerRules: mergePlannerRules(saved?.plannerRules) };
      setSiteSettings(next);
      listeners.forEach((fn) => fn());
      return next;
    }
    const next = { ...DEFAULT_SETTINGS, ...values };
    next.plannerRules = mergePlannerRules(values?.plannerRules);
    storage.setJSON(SETTINGS_KEY, next);
    setSiteSettings(next);
    return next;
  },
  subscribe(fn) {
    listeners.add(fn);
    const stop = storage.subscribe(SETTINGS_KEY, fn);
    return () => { listeners.delete(fn); stop(); };
  },
};

/* ---------------------------------------------------------
   DASHBOARD  – real numbers computed from the records above
   Server mode: GET /api/admin/stats (routes/admin.js) gives the same numbers
--------------------------------------------------------- */
export const dashboardService = {
  async getStats() {
    // BACKEND CALL: GET /api/admin/stats  -> server/routes/admin.js (dashboard numbers)
    if (API_MODE) return api("/admin/stats");
    const [bookings, customers, reviews, messages, trips] = await Promise.all([
      bookingsService.list(), customersService.list(), reviewsService.list(), messagesService.list(), tripsService.list(),
    ]);
    const destinations = destinationService.getDestinations();
    const counted = bookings.filter((b) => !["Cancelled", "Refunded"].includes(b.status));
    return {
      destinations: destinations.length,
      publishedDestinations: destinations.filter((d) => d.published !== false).length,
      trips: trips.length,
      bookings: bookings.length,
      pendingBookings: bookings.filter((b) => b.status === "Pending").length,
      customers: customers.length,
      // money actually collected, matching GET /api/admin/stats
      revenue: counted.reduce((sum, b) => sum + (Number(b.amountPaid) || 0), 0),
      pendingReviews: reviews.filter((r) => r.status === "Pending").length,
      unreadMessages: messages.filter((m) => m.status === "Unread").length,
      recentBookings: bookings.slice(0, 5),
    };
  },
};
