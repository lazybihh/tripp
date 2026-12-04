// Trip reminders: an email (and dashboard note) to customers whose confirmed trip starts within the next few days.
// Run it once a day (cron / hosting scheduler): `npm run reminders`. Safe to run more often: each booking is reminded once.
import Booking from "../models/Booking.js";
import { notifyBooking } from "./notify.js";

export async function sendTripReminders({ daysAhead = 3, now = new Date() } = {}) {
  const today = now.toISOString().slice(0, 10);
  const limit = new Date(now.getTime() + daysAhead * 86400_000).toISOString().slice(0, 10);
  let sent = 0;
  for (const booking of await Booking.find({ status: "Confirmed" })) {
    const date = String(booking.date || "");
    if (date < today || date > limit) continue;
    const note = await notifyBooking(booking, {
      title: `Your trip to ${booking.destination} starts on ${date}`,
      body: `A reminder for booking ${booking.id}.${booking.balanceDue > 0 ? ` Please pay the remaining balance before you travel.` : ""} Check your pickup details in your account.`,
      type: "reminder", key: `${booking.id}:reminder`,
    });
    if (note && Date.now() - new Date(note.createdAt || Date.now()).getTime() < 60_000) sent += 1;
  }
  return sent;
}
