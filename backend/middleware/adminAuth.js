// ADMIN LOGIN
// Administrators log in at POST /api/admin/login. The server answers with an httpOnly cookie that holds a
// short-lived token. Every admin route goes through adminOnly(), which checks that token on the SERVER.
// Nothing about admin access is decided in the browser.
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import Admin from "../models/Admin.js";
import { HttpError } from "./errors.js";

const COOKIE_NAME = "admin_token";
const HOURS = 8;

function cookieSettings() {
  return {
    httpOnly: true,
    sameSite: config.production ? "none" : "lax",
    secure: config.production,
  };
}

export function signAdminIn(res, admin) {
  const token = jwt.sign({ sub: admin.id, kind: "admin" }, config.adminJwtSecret, { expiresIn: `${HOURS}h` });
  res.cookie(COOKIE_NAME, token, { ...cookieSettings(), maxAge: HOURS * 60 * 60 * 1000 });
}

export function signAdminOut(res) {
  res.clearCookie(COOKIE_NAME, cookieSettings());
}

async function findLoggedInAdmin(req) {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.adminJwtSecret);
    if (payload.kind !== "admin") return null;
    const admin = await Admin.findOne({ id: payload.sub });
    return admin && admin.status === "Active" ? admin : null;
  } catch {
    return null; // bad or expired token = not logged in
  }
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Use on every admin route. 401 if nobody is logged in as an admin.
// For changes (POST/PATCH/PUT/DELETE) the browser must also send the X-Requested-With header: a header like
// that cannot be added by another website without CORS approval, which blocks cross-site request forgery.
export async function adminOnly(req, res, next) {
  try {
    const admin = await findLoggedInAdmin(req);
    if (!admin) throw new HttpError(401, "Administrator login required.");
    if (!SAFE_METHODS.has(req.method) && !req.get("x-requested-with")) {
      throw new HttpError(403, "Missing request header.");
    }
    req.admin = admin;
    next();
  } catch (error) {
    next(error);
  }
}

// Use after adminOnly for actions only the owner may do (for example adding administrators).
export function ownerOnly(req, res, next) {
  if (req.admin?.role !== "owner") return next(new HttpError(403, "Only the owner administrator can do this."));
  next();
}

// Sets req.admin when an admin is logged in, otherwise null. Never blocks.
export async function optionalAdmin(req, res, next) {
  try {
    req.admin = await findLoggedInAdmin(req);
    next();
  } catch (error) {
    next(error);
  }
}
