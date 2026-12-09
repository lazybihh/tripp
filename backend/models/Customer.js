// A customer account (created on the Register page after the phone number is verified by OTP).
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const customerSchema = new mongoose.Schema(
  {
    id: idField,
    // An account made from a verified phone number can start with no name and no email.
    // The customer adds them later in the account dashboard.
    name: { type: String, default: "", trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    phone: { type: String, default: "" }, // stored as +91XXXXXXXXXX (see utils/phone.js)
    phoneVerified: { type: Boolean, default: false },
    phoneVerifiedAt: Date,
    lastLoginAt: Date,
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    passwordHash: { type: String, default: "" }, // old accounts only; new accounts have no password
  },
  { ...schemaOptions, timestamps: true }
);
// one account per verified phone number (blank phones of old accounts are ignored)
customerSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $gt: "" } } });
// one account per email; many accounts can have no email yet, so blank emails are not indexed
customerSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $gt: "" } } });

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;
