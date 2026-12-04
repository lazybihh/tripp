// Purpose: Manages bookings and the signed-in customer's booking list. including booking chat.
import { createCollection } from "./storage";
import { API_MODE, api } from "./api";
import { authService } from "./authService";
/* ---------------------------------------------------------
   BOOKINGS   (written by CreateTrip / BookingSummary, managed in Admin)
   { id, destination, country, date, days, travellers, totalBudget,
     status: Confirmed | Pending | Cancelled, isActive, paymentStatus, bookedAt,
     customerId, customerName, customerEmail, ... }
   The storage key is the one the site already used, so saved bookings stay.
--------------------------------------------------------- */
export const BOOKING_STATUSES = ["Confirmed", "Pending", "Cancelled"];

const bookingStore = createCollection("tripBookings", {
  endpoint: "/bookings",
  idPrefix: "BK",
  sort: (a, b) => String(b.bookedAt || b.createdAt || "").localeCompare(String(a.bookedAt || a.createdAt || "")),
});

export const bookingsService = {
  ...bookingStore,
  // attaches the signed-in customer (if any) so Admin can link booking -> customer
  async create(data) {
    // API mode: the server reads the logged-in customer from the login cookie
    const customer = API_MODE ? null : await authService.getSession();
    return bookingStore.create({
      status: "Confirmed",
      isActive: true,
      bookedAt: new Date().toISOString(),
      ...(customer ? { customerId: customer.id, customerName: customer.name, customerEmail: customer.email } : {}),
      ...data,
    });
  },
  updateStatus(id, status) {
    return bookingStore.update(id, { status });
  },
  updateActive(id, isActive) {
    return bookingStore.update(id, { isActive });
  },
  async updateAdminPickup(id, payload) {
    if (API_MODE) {
      const updated = await api(`/bookings/${encodeURIComponent(id)}/pickup`, { method: "PATCH", body: payload });
      myBookingListeners.forEach((fn) => fn());
      return updated;
    }
    const patch = {};
    if (payload.address || payload.contactPhone !== undefined) {
      patch.pickupAddress = payload.address;
      patch.pickupContactPhone = payload.contactPhone;
    }
    if (typeof payload.pickupConfirmed === "boolean") {
      patch.pickupConfirmed = payload.pickupConfirmed;
    }
    return bookingStore.update(id, patch);
  },
  updatePickup(id, pickup) {
    return bookingStore.update(id, {
      pickup,
      pickupCityId: pickup?.ownTransport ? "" : (pickup?.cityId || ""),
      pickupCity: pickup?.ownTransport ? "" : (pickup?.cityName || ""),
      pickupAddress: pickup?.address || null,
      pickupContactPhone: pickup?.contactPhone || "",
    });
  },
};

// The "My Trips" page: a customer only sees their own bookings.
// Local mode has one browser = one customer, so it lists everything.
const myBookingListeners = new Set();

export const myBookingsService = API_MODE
  ? {
      key: "myBookings",
      // BACKEND CALL: GET /api/bookings/mine  -> server/routes/bookings.js (the logged-in customer's bookings)
      list: () => api("/bookings/mine"),
      async updatePickup(id, pickup) {
        const updated = await api(`/bookings/mine/${encodeURIComponent(id)}/pickup`, { method: "PATCH", body: { pickup } });
        myBookingListeners.forEach((fn) => fn());
        return updated;
      },
      async remove(id) {
        // BACKEND CALL: DELETE /api/bookings/mine/:id  -> server/routes/bookings.js
        await api(`/bookings/mine/${encodeURIComponent(id)}`, { method: "DELETE" });
        myBookingListeners.forEach((fn) => fn());
      },
      subscribe(fn) {
        myBookingListeners.add(fn);
        return () => myBookingListeners.delete(fn);
      },
    }
  : bookingsService;


// Booking conversations are part of the booking workflow.
const chatEnc = encodeURIComponent;
export const bookingChatService = {
  available: API_MODE,
  listMine: (bookingId) => api(`/booking-chat/mine/${chatEnc(bookingId)}`),
  sendMine: (bookingId, text) => api(`/booking-chat/mine/${chatEnc(bookingId)}`, { method: "POST", body: { text } }),
  unreadMine: () => api("/booking-chat/mine/unread"),
  listAdmin: (bookingId) => api(`/booking-chat/admin/${chatEnc(bookingId)}`),
  sendAdmin: (bookingId, text) => api(`/booking-chat/admin/${chatEnc(bookingId)}`, { method: "POST", body: { text } }),
  unreadAdmin: () => api("/booking-chat/admin/unread"),
};
