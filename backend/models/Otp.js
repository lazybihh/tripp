// One pending phone code. Only a scrambled (HMAC) copy of the code is stored, never the code itself.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const otpSchema = new mongoose.Schema(
  {
    id: idField,
    phone: { type: String, required: true, index: true },
    purpose: { type: String, enum: ["login", "register", "guest", "phone-change"], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    consumed: { type: Boolean, default: false },
    sentAt: { type: Date, default: Date.now },
  },
  { ...schemaOptions, timestamps: true }
);
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 }); // MongoDB deletes old codes automatically

export default mongoose.model("Otp", otpSchema);
