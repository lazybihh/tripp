import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const tripDraftSchema = new mongoose.Schema(
  {
    id: idField,
    customerId: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
    adults: Number,
    kids: Number,
    kidAges: [Number],
    timeOfDay: String,
    rooms: Number,
    extraBeds: Number,
    roomTypeId: String,
    hotel: Mixed,
    mealPlan: String,
    foodSelections: [String],
    outbound: Mixed,
    return: Mixed,
    pickup: Mixed,
  },
  { ...schemaOptions, timestamps: true }
);

tripDraftSchema.index({ customerId: 1 }, { unique: true });

tripDraftSchema.set("toJSON", {
  ...schemaOptions.toJSON,
  transform: function (doc, ret) {
    delete ret._id;
    delete ret.customerId;
    return ret;
  },
});

const TripDraft = mongoose.model("TripDraft", tripDraftSchema);

export default TripDraft;
