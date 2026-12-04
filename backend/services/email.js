// Sends an email. EMAIL_PROVIDER in .env picks how:
//   console  development/tests: keeps or prints the email (never used in production)
//   smtp     real email through any SMTP server (Gmail app password, Brevo, SES SMTP, Zoho ...)
// Email is only for communication (confirmations, receipts, updates). It never proves who someone is.
import nodemailer from "nodemailer";
import { config } from "../config/env.js";

// in tests the console provider keeps emails here
export const testEmailOutbox = [];
// tests only: make the console provider fail, to check that failures are recorded, not hidden
export const testEmailControl = { fail: false };

let transport = null;
function smtp() {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: config.smtpHost, port: config.smtpPort, secure: config.smtpSecure,
      auth: { user: config.smtpUser, pass: config.smtpPass },
    });
  }
  return transport;
}

const providers = {
  async console(message) {
    if (config.testing && testEmailControl.fail) throw new Error("Simulated email failure");
    if (config.testing) testEmailOutbox.push(message);
    else console.log(`[EMAIL to ${message.to}] ${message.subject}`);
    return { id: "console" };
  },
  async smtp(message) {
    const info = await smtp().sendMail({ from: config.emailFrom, ...message });
    return { id: info.messageId || "" };
  },
};

export async function sendEmail(message) {
  if (!message?.to) throw new Error("No email address.");
  return providers[config.emailProvider](message);
}

const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// One branded template for every customer email.
export function renderEmail({ title, body, booking }) {
  const lines = booking ? [
    ["Booking", booking.id], ["Destination", booking.destination], ["Travel date", booking.date],
    ["Travellers", booking.travellers],
  ].filter(([, v]) => v !== undefined && v !== "") : [];
  const text = [title, "", body, ...(lines.length ? ["", ...lines.map(([k, v]) => `${k}: ${v}`)] : []), "", "Tripper"].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f1ea;font-family:Arial,sans-serif;color:#1d2a35">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#12263a;color:#fff;padding:18px 24px;font-size:18px;letter-spacing:1px">TRIPPER</td></tr>
<tr><td style="padding:24px"><h2 style="margin:0 0 12px;font-size:20px">${esc(title)}</h2>
<p style="margin:0 0 16px;line-height:1.5">${esc(body)}</p>
${lines.length ? `<table cellpadding="6" style="border-top:1px solid #e6e0d2;width:100%;font-size:14px">${lines.map(([k, v]) => `<tr><td style="color:#6b7280">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join("")}</table>` : ""}
</td></tr><tr><td style="padding:14px 24px;background:#faf8f3;font-size:12px;color:#6b7280">You are receiving this because of a booking made with this email address.</td></tr>
</table></td></tr></table></body></html>`;
  return { text, html };
}
