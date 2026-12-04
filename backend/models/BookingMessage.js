// One chat message between a customer and the admin, about one booking.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const bookingMessageSchema = new mongoose.Schema(
  {
    id: idField,
    bookingId: { type: String, required: true, index: true },
    customerId: { type: String, required: true },
    sender: { type: String, enum: ["customer", "admin"], required: true },
    senderName: { type: String, default: "" },
    text: { type: String, required: true, maxlength: 2000 },
    readByAdmin: { type: Boolean, default: false },
    readByCustomer: { type: Boolean, default: false },
  },
  { ...schemaOptions, timestamps: true }
);

bookingMessageSchema.index({ bookingId: 1, createdAt: 1 });

const BookingMessage = mongoose.model("BookingMessage", bookingMessageSchema);

export default BookingMessage;
