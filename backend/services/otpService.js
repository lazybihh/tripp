// Phone codes (OTP): create, send, check. Rules:
//   6 digits, valid 5 minutes, 5 wrong tries then the code is dead,
//   one new code per 30 seconds, at most 5 codes per phone and purpose per hour.
// OTP_TEST_CODE (development only) is also accepted, so you can type it without the SMS.
// The code is never returned by the API and never stored in plain text.
import crypto from "node:crypto";
import { config } from "../config/env.js";
import Otp from "../models/Otp.js";
import { HttpError } from "../middleware/errors.js";
import { newId } from "../utils/ids.js";
import { sendSms } from "./sms.js";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RESEND_SECONDS = 30;
export const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_PER_HOUR = 5;

const hashCode = (phone, purpose, code) =>
  crypto.createHmac("sha256", config.jwtSecret).update(`${phone}|${purpose}|${code}`).digest("hex");

export async function sendOtp(phone, purpose) {
  const now = Date.now();
  const recent = (await Otp.find({ phone, purpose })).filter((row) => now - new Date(row.sentAt).getTime() < 3600_000);
  const last = recent.sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt))[0];
  if (last) {
    const wait = OTP_RESEND_SECONDS - Math.floor((now - new Date(last.sentAt).getTime()) / 1000);
    if (wait > 0) {
      const error = new HttpError(429, `Please wait ${wait} seconds before asking for a new code.`);
      error.retryAfter = wait;
      throw error;
    }
  }
  if (recent.length >= OTP_MAX_PER_HOUR) {
    throw new HttpError(429, "Too many codes requested for this number. Please try again in an hour.");
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  // older codes for this phone and purpose stop working as soon as a new one is sent
  for (const row of recent) {
    if (!row.consumed) { row.consumed = true; await row.save(); }
  }
  await Otp.create({
    id: newId("OTP"), phone, purpose, codeHash: hashCode(phone, purpose, code),
    expiresAt: new Date(now + OTP_TTL_MS), sentAt: new Date(now),
  });
  try {
    await sendSms(phone, `${code} is your Tripper verification code. It is valid for 5 minutes. Do not share it with anyone.`, { otp: code });
  } catch (error) {
    console.error("Could not send OTP SMS:", error.message);
    throw new HttpError(502, "We could not send the code right now. Please try again in a moment.");
  }
  return { expiresInSeconds: OTP_TTL_MS / 1000, resendInSeconds: OTP_RESEND_SECONDS };
}

// Throws a clear HttpError when the code is wrong, expired or already used.
export async function verifyOtp(phone, purpose, code) {
  const entered = String(code ?? "").trim();
  if (!/^\d{6}$/.test(entered)) throw new HttpError(400, "Enter the 6-digit code.");
  // development shortcut: the fixed code from OTP_TEST_CODE always works (env.js refuses it in production)
  if (config.otpTestCode && entered === config.otpTestCode) return true;
  const rows = (await Otp.find({ phone, purpose, consumed: false })).sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
  const otp = rows[0];
  if (!otp) throw new HttpError(400, "No active code for this number. Please request a new one.");
  if (new Date(otp.expiresAt).getTime() < Date.now()) {
    otp.consumed = true; await otp.save();
    throw new HttpError(400, "This code has expired. Please request a new one.");
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    otp.consumed = true; await otp.save();
    throw new HttpError(400, "Too many wrong attempts. Please request a new code.");
  }
  const expected = Buffer.from(otp.codeHash, "hex");
  const actual = Buffer.from(hashCode(phone, purpose, entered), "hex");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    otp.attempts += 1;
    if (otp.attempts >= OTP_MAX_ATTEMPTS) otp.consumed = true;
    await otp.save();
    const left = OTP_MAX_ATTEMPTS - otp.attempts;
    throw new HttpError(400, left > 0 ? `That code is not correct. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong attempts. Please request a new code.");
  }
  otp.consumed = true; // a code works only once
  await otp.save();
  return true;
}
