// All settings come from the .env file. Only this file and the test script read process.env.
import "dotenv/config";

// Stops the server with a clear message if a must-have setting is missing
function mustHave(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error("Missing " + name + " in the .env file.");
  }
  return value;
}

const port = Number(process.env.PORT || 5000);
const mediaStorageProvider = process.env.MEDIA_STORAGE_PROVIDER || "local";

if (!["local", "cloudinary"].includes(mediaStorageProvider)) {
  throw new Error("MEDIA_STORAGE_PROVIDER must be local or cloudinary.");
}

if (mediaStorageProvider === "cloudinary" && (
  !process.env.CLOUDINARY_CLOUD_NAME ||
  !process.env.CLOUDINARY_API_KEY ||
  !process.env.CLOUDINARY_API_SECRET
)) {
  throw new Error("Cloudinary storage requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
}

const smsProvider = process.env.SMS_PROVIDER || "console";
const paymentProvider = process.env.PAYMENT_PROVIDER || "mock";
const production = process.env.NODE_ENV === "production";

if (!["console", "twilio", "msg91"].includes(smsProvider)) {
  throw new Error("SMS_PROVIDER must be console, twilio or msg91.");
}
if (!["mock", "razorpay"].includes(paymentProvider)) {
  throw new Error("PAYMENT_PROVIDER must be mock or razorpay.");
}
// A live site must never fake OTP delivery or payments.
if (production && smsProvider === "console") {
  throw new Error("Set SMS_PROVIDER=twilio (with its credentials) in production. The console provider only prints codes.");
}
if (production && paymentProvider === "mock") {
  throw new Error("Set PAYMENT_PROVIDER=razorpay (with its keys) in production. The mock provider accepts fake payments.");
}
if (smsProvider === "twilio" && !(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM)) {
  throw new Error("Twilio needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM.");
}
if (smsProvider === "msg91" && !(process.env.MSG91_AUTH_KEY && process.env.MSG91_OTP_TEMPLATE_ID)) {
  throw new Error("MSG91 needs MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID (the DLT-approved template).");
}
// OTP_TEST_CODE: a fixed code for local testing, typed instead of the texted code.
// Ignored in production and in tests, so it can never weaken a live site or the test suite.
const otpTestCode = production || process.env.NODE_ENV === "test" ? "" : process.env.OTP_TEST_CODE || "";
if (otpTestCode && !/^\d{6}$/.test(otpTestCode)) {
  throw new Error("OTP_TEST_CODE must be exactly 6 digits.");
}
const emailProvider = process.env.EMAIL_PROVIDER || "console";
if (!["console", "smtp"].includes(emailProvider)) {
  throw new Error("EMAIL_PROVIDER must be console or smtp.");
}
if (emailProvider === "smtp" && !(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.EMAIL_FROM)) {
  throw new Error("SMTP needs SMTP_HOST, SMTP_USER, SMTP_PASS and EMAIL_FROM.");
}
if (production && emailProvider === "console") {
  throw new Error("Set EMAIL_PROVIDER=smtp (with its settings) in production. The console provider only prints emails.");
}
// Secrets that sign logins must be long and not the example value.
const jwtSecret = mustHave("JWT_SECRET");
const adminJwtSecret = process.env.ADMIN_JWT_SECRET || jwtSecret + ":admin";
if (production) {
  for (const [name, value] of [["JWT_SECRET", jwtSecret], ["ADMIN_JWT_SECRET", process.env.ADMIN_JWT_SECRET || ""]]) {
    if (value.length < 32 || /change-?me|secret|example/i.test(value)) {
      throw new Error(`${name} must be a random string of at least 32 characters in production (see .env.example).`);
    }
  }
  if (adminJwtSecret === jwtSecret) throw new Error("ADMIN_JWT_SECRET must differ from JWT_SECRET.");
}
if (paymentProvider === "razorpay" && !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)) {
  throw new Error("Razorpay needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
}

export const config = {
  smsProvider,
  otpTestCode,
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioFrom: process.env.TWILIO_FROM || "",
  msg91AuthKey: process.env.MSG91_AUTH_KEY || "",
  msg91OtpTemplateId: process.env.MSG91_OTP_TEMPLATE_ID || "",
  msg91OtpVar: process.env.MSG91_OTP_VAR || "OTP",
  msg91SenderId: process.env.MSG91_SENDER_ID || "",
  emailProvider,
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || "",
  paymentProvider,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  // default share of the trip price paid up front (Admin can change it in Settings)
  advancePercent: Math.min(100, Math.max(1, Number(process.env.ADVANCE_PERCENT || 30))),

  port: port,
  mongoUri: mustHave("MONGODB_URI"),
  jwtSecret,
  adminJwtSecret,

  // address of the React site (used for CORS and cookies)
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",

  // address of THIS server (used to build image links), without a trailing "/"
  publicUrl: (process.env.PUBLIC_URL || "http://localhost:" + port).replace(/\/$/, ""),
  mediaStorageProvider,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || "travel-explorer",

  production,
  testing: process.env.NODE_ENV === "test",
};
