import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const mediaAssetSchema = new mongoose.Schema(
  {
    id: idField,
    url: { type: String, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true, maxlength: 255 },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true, min: 1 },
    provider: { type: String, enum: ["local", "cloudinary"], required: true },
    resourceType: { type: String, enum: ["image", "video"], required: true },
    publicId: { type: String, default: "" },
  },
  { ...schemaOptions, timestamps: true }
);

mediaAssetSchema.index({ createdAt: -1 });

const MediaAsset = mongoose.model("MediaAsset", mediaAssetSchema);

export default MediaAsset;
