# Remaining work (updated at hand-off)

## Done in this round
- App.jsx: nested /account routes (RequireLogin), /booking-status/:id (guest), /booking and /register redirects, every admin route except login behind RequireAdmin.
- AdminLayout: Support + Administrators links (Administrators owner-only), admin context forwarded through Outlet.
- New AdminSupport.jsx (list, filter, reply, reply and close) and AdminAdministrators.jsx (list, add, activate/deactivate, owner only).
- AdminBookings: approve / reject, approve / reject cancellation, "Send refund to payment gateway" (never marks a refund complete itself), real status + workflow filter, email delivery status and errors per booking.
- Checkout success wording: updates go by email and the dashboard; SMS is for OTP.
- Tripper branding in OTP SMS, emails and the payment window. Old Account.jsx removed (replaced by pages/account/*).
- BookingSummary: first traveller's name is now prefilled once the account loads.

## Not done / needs you
1. Restore the frontend package.json / index.html / vite config (see FRONTEND_SETUP_NEEDED.md), then `npm install`.
2. `cd backend && npm install` (nodemailer is new and was not in the old node_modules), then `npm test`.
3. Real SMS / email / Razorpay credentials in backend/.env (see .env.example).
4. Full verification not yet finished: see the report in the chat.
5. The large admin redesign has NOT been started.
6. Settings default site name "Travel Explorer" (existing admin settings) was left as is.
