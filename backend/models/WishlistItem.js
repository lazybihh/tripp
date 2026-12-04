import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const wishlistItemSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true },
    destinationId: { type: String, required: true },
  },
  { ...schemaOptions, timestamps: true }
);

wishlistItemSchema.index({ customerId: 1, destinationId: 1 }, { unique: true });

wishlistItemSchema.set("toJSON", {
  ...schemaOptions.toJSON,
  transform: function (doc, ret) {
    delete ret._id;
    delete ret.customerId;
    return ret;
  },
});

const WishlistItem = mongoose.model("WishlistItem", wishlistItemSchema);

export default WishlistItem;
