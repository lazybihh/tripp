// A message to a customer about their booking (shown in the dashboard and sent by SMS).
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const notificationSchema = new mongoose.Schema(
  {
    id: idField,
    customerId: { type: String, index: true },
    phone: { type: String, index: true },
    bookingId: { type: String, index: true },
    type: { type: String, default: "booking" },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    read: { type: Boolean, default: false },
    smsSent: { type: Boolean, default: false },
    emailStatus: { type: String, enum: ["pending", "sent", "failed", "skipped"], default: "skipped" },
    emailError: { type: String, default: "" },
    dedupeKey: { type: String, index: true, sparse: true }, // the same key is only sent once
  },
  { ...schemaOptions, timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
