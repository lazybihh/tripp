// The banner (image or video) shown at the top of the Plan Trip page. There is only ONE record.
//   content  = { "tripform.banner.default": url, "tripform.banner.<destinationId>": url, ... }
//   saved    = kept for future "Save permanently" support
//   original = the default content below
// A destination without its own banner shows the default one.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const tripFormContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false }
);

const TripFormContent = mongoose.model("TripFormContent", tripFormContentSchema);

export default TripFormContent;

// ---------- DEFAULT CONTENT ----------
// Saved by config/defaultData.js when the database is empty. Existing records are never touched.
export const defaultTripFormContent = {
  "tripform.banner.default": "/trip1-small.mp4",
};
