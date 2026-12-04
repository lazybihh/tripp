// A message sent from the Contact page.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const messageSchema = new mongoose.Schema(
  {
    id: idField,
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: String,
    message: { type: String, required: true },
    status: { type: String, enum: ["Unread", "Read"], default: "Unread" },
  },
  { ...schemaOptions, timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
