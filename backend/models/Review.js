// A review a visitor wrote about a destination. The admin must approve it first.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const reviewSchema = new mongoose.Schema(
  {
    id: idField,
    destinationId: { type: String, default: "", index: true },
    customerId: { type: String, default: "", index: true },
    customer: { type: String, required: true }, // the name of the person who wrote it
    rating: { type: Number, min: 1, max: 5, required: true },
    review: { type: String, required: true },
    status: { type: String, enum: ["Approved", "Pending", "Hidden"], default: "Pending" },
  },
  { ...schemaOptions, timestamps: true }
);

const Review = mongoose.model("Review", reviewSchema);

export default Review;
