// Creates the first (owner) administrator from ADMIN_EMAIL and ADMIN_PASSWORD when no administrator exists yet.
// The password comes from the environment only; it is never written in the code.
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import { newId } from "../utils/ids.js";

export const MIN_ADMIN_PASSWORD = 10;

export function passwordProblem(password) {
  const value = String(password || "");
  if (value.length < MIN_ADMIN_PASSWORD) return `Use at least ${MIN_ADMIN_PASSWORD} characters.`;
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) return "Use letters and numbers.";
  return "";
}

export async function ensureFirstAdmin(env = process.env, log = console) {
  if (await Admin.countDocuments({}) > 0) return { created: false };
  const email = String(env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(env.ADMIN_PASSWORD || "");
  if (!email || !password) {
    log.warn("No administrator exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env and restart to create the first one.");
    return { created: false };
  }
  const problem = passwordProblem(password);
  if (problem) throw new Error("ADMIN_PASSWORD is too weak. " + problem);
  await Admin.create({
    id: newId("AD"), name: String(env.ADMIN_NAME || "Owner").trim() || "Owner", email,
    passwordHash: await bcrypt.hash(password, 12), role: "owner", createdBy: "setup",
  });
  log.log(`First administrator created: ${email}. Remove ADMIN_PASSWORD from .env now.`);
  return { created: true };
}
