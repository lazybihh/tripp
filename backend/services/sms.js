// Sends a text message. SMS_PROVIDER in .env picks how:
//   console  development only: prints the message in this terminal (never used in production)
//   twilio   real SMS through Twilio's REST API
//   msg91    real SMS through MSG91's Flow API (India: needs a DLT-registered sender and template)
// To add another provider (Gupshup ...) add a function below and one line in `providers`.
import { config } from "../config/env.js";

// in tests the console provider keeps messages here so a test can read the code that was "sent"
export const testOutbox = [];

const providers = {
  async console(to, text) {
    if (config.testing) testOutbox.push({ to, text });
    else console.log(`[SMS to ${to}] ${text}`);
  },
  async twilio(to, text) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Messages.json`;
    const auth = Buffer.from(`${config.twilioAccountSid}:${config.twilioAuthToken}`).toString("base64");
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: to, From: config.twilioFrom, Body: text }),
    });
    if (!response.ok) throw new Error(`SMS provider error (${response.status})`);
  },
  // MSG91 sends only DLT-approved templates. Here only the OTP template is used: it holds one variable
  // (default name OTP, set MSG91_OTP_VAR if yours differs). The mobile must be digits with country code, no "+".
  async msg91(to, text, meta = {}) {
    if (!meta.otp) throw new Error("MSG91 is configured for OTP texts only.");
    const response = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: { authkey: config.msg91AuthKey, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        template_id: config.msg91OtpTemplateId,
        ...(config.msg91SenderId ? { sender: config.msg91SenderId } : {}),
        short_url: "0",
        recipients: [{ mobiles: String(to).replace(/\D/g, ""), [config.msg91OtpVar]: meta.otp }],
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.type === "error") throw new Error(`SMS provider error (${response.status})`);
  },
};

// meta.otp = the code, for providers that send a registered OTP template instead of free text
export async function sendSms(to, text, meta = {}) {
  return providers[config.smsProvider](to, text, meta);
}

// MSG91 (DLT) is used for OTP only; booking updates go by email and the dashboard instead.
export const canSendNotices = () => config.smsProvider !== "msg91";
