// Purpose: Administrator actions that are not plain list/edit calls: booking decisions, support replies, notification status.
// Every route here needs an administrator login on the server; the browser only sends the request.
import { api } from "./api";

const enc = encodeURIComponent;

export const bookingDecisionService = {
  // BACKEND CALL: POST /api/bookings/:id/decision  -> server/routes/bookingRoutes.js
  // action: approve | reject | approve-cancellation | reject-cancellation | mark-refunded
  // mark-refunded only STARTS the refund at the payment gateway. The booking becomes "Refunded" when the gateway confirms.
  decide: (id, { action, note, refundAmount }) => api(`/bookings/${enc(id)}/decision`, {
    method: "POST",
    body: { action, note, ...(refundAmount !== undefined && refundAmount !== "" ? { refundAmount: Number(refundAmount) } : {}) },
  }),
};

export const adminSupportService = {
  // BACKEND CALL: GET /api/account/admin/support
  list: () => api("/account/admin/support"),
  // BACKEND CALL: POST /api/account/admin/support/:id/reply  { text, close }
  reply: (id, text, close = false) => api(`/account/admin/support/${enc(id)}/reply`, { method: "POST", body: { text, close } }),
};

export const adminNotificationService = {
  // BACKEND CALL: GET /api/account/admin/notifications?bookingId=  (emailStatus: sent | failed | skipped | pending)
  list: (bookingId) => api(`/account/admin/notifications${bookingId ? `?bookingId=${enc(bookingId)}` : ""}`),
};
