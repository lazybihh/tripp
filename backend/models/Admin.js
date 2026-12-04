// An administrator account. Created from the ADMIN_EMAIL / ADMIN_PASSWORD settings on first start,
// and afterwards only by an existing "owner" administrator. There is no public admin registration.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";

const adminSchema = new mongoose.Schema(
  {
    id: idField,
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["owner", "admin"], default: "admin" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    lastLoginAt: Date,
    createdBy: { type: String, default: "" },
  },
  { ...schemaOptions, timestamps: true }
);

const Admin = mongoose.model("Admin", adminSchema);
export default Admin;
