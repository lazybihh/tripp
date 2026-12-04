// Purpose: Customer dashboard data (overview, payments, notifications, support) and booking actions (read one, cancel).
import { api } from "./api";

const enc = encodeURIComponent;

export const accountService = {
  // BACKEND CALL: GET /api/account/summary  -> server/routes/accountRoutes.js
  summary: () => api("/account/summary"),
  payments: () => api("/account/payments"),
  notifications: () => api("/account/notifications"),
  markNotificationsRead: () => api("/account/notifications/read", { method: "POST" }),
  tickets: () => api("/account/support"),
  createTicket: (data) => api("/account/support", { method: "POST", body: data }),
};

export const bookingActions = {
  // BACKEND CALL: GET /api/bookings/mine/:id  -> a logged-in customer's booking
  getMine: (id) => api(`/bookings/mine/${enc(id)}`),
  // BACKEND CALL: GET /api/bookings/session/:id  -> owner only: logged in, or a guest who verified the number
  getOwn: (id) => api(`/bookings/session/${enc(id)}`),
  // BACKEND CALL: POST /api/bookings/:id/cancel
  cancel: (id, reason) => api(`/bookings/${enc(id)}/cancel`, { method: "POST", body: { reason } }),
  // BACKEND CALL: POST /api/bookings  -> create the booking (the phone must have been verified by OTP)
  create: (data) => api("/bookings", { method: "POST", body: data }),
};
