// One payment attempt for a booking (the gateway order, and what came of it).
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const paymentSchema = new mongoose.Schema(
  {
    id: idField,
    bookingId: { type: String, required: true, index: true },
    customerId: { type: String, index: true },
    phone: { type: String, index: true },
    type: { type: String, enum: ["advance", "balance", "refund"], required: true },
    amount: { type: Number, required: true }, // rupees
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["created", "paid", "failed", "pending", "refunded"], default: "created" },
    gateway: { type: String, default: "mock" },
    gatewayOrderId: { type: String, index: true },
    gatewayPaymentId: String,
    gatewayRefundId: { type: String, index: true, sparse: true },
    approvedBy: String, // administrator who approved a refund
    failureReason: String,
    paidAt: Date,
    refundedAt: Date,
  },
  { ...schemaOptions, timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
