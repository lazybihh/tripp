// Tells a customer about their booking: saves a dashboard notification, sends a short SMS and an email.
// - A failed SMS or email never breaks the booking action that caused it.
// - The result of each channel is saved (emailStatus: sent | failed | skipped), never faked.
// - Pass `key` to make the notification safe to repeat: the same key is only ever sent once
//   (payment callbacks and webhooks can arrive several times).
import Notification from "../models/Notification.js";
import Settings from "../models/Settings.js";
import { newId } from "../utils/ids.js";
import { sendSms, canSendNotices } from "./sms.js";
import { sendEmail, renderEmail } from "./email.js";

export async function notifyBooking(booking, { title, body, type = "booking", key = "", sms = true }) {
  if (key) {
    const [existing] = await Notification.find({ dedupeKey: key });
    if (existing) return existing;
  }
  const phone = booking.customerPhone || booking.contact?.phone || "";
  const email = booking.customerEmail || booking.contact?.email || "";
  const note = await Notification.create({
    id: newId("NT"), customerId: booking.customerId || undefined, phone, bookingId: booking.id, type, title, body,
    dedupeKey: key || undefined, emailStatus: email ? "pending" : "skipped",
  });
  let settings = null;
  try { settings = await Settings.findOne(); } catch { /* use defaults */ }
  const on = settings?.notifications !== false;
  if (sms && on && phone && canSendNotices()) {
    try {
      await sendSms(phone, `${title}. ${body}`.slice(0, 300));
      note.smsSent = true;
    } catch (error) {
      console.error("Could not send notification SMS:", error.message);
    }
  }
  if (email && on) {
    try {
      const rendered = renderEmail({ title, body, booking });
      await sendEmail({ to: email, subject: title, ...rendered });
      note.emailStatus = "sent";
    } catch (error) {
      note.emailStatus = "failed";
      note.emailError = String(error.message || "Email failed").slice(0, 200);
      console.error("Could not send notification email:", error.message);
    }
  } else if (email) {
    note.emailStatus = "skipped";
  }
  await note.save();
  return note;
}
