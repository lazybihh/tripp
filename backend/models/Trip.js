// A trip package the admin manages (Admin > Trips).
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const tripSchema = new mongoose.Schema(
  {
    id: idField,
    name: { type: String, required: true },
    location: String,
    duration: String,
    price: String,
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    pickup: mongoose.Schema.Types.Mixed,
  },
  { ...schemaOptions, timestamps: true }
);

const Trip = mongoose.model("Trip", tripSchema);

export default Trip;
