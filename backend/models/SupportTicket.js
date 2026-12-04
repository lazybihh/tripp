// A customer's support question, optionally about one booking. Admin answers in the booking chat or here.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const supportTicketSchema = new mongoose.Schema(
  {
    id: idField,
    customerId: { type: String, required: true, index: true },
    customerName: String,
    bookingId: { type: String, default: "" },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["Open", "Answered", "Closed"], default: "Open" },
    replies: { type: [{ from: String, text: String, at: Date }], default: [] },
  },
  { ...schemaOptions, timestamps: true }
);

export default mongoose.model("SupportTicket", supportTicketSchema);
