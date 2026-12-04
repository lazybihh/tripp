// IMAGE / VIDEO UPLOADS     mounted at /api/uploads
//
//   POST /api/uploads    Admin forms -> send ONE file (form field name: "file")
//                        answer: { id, url, mimetype, size, provider, ... }
//
// React side: frontend/src/services/uploadService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import multer from "multer";
import { config } from "../config/env.js";
import MediaAsset from "../models/MediaAsset.js";
import { HttpError } from "../middleware/errors.js";
import { newId } from "../utils/ids.js";



// ---- Inline controller logic: uploadController ----
// IMAGE / VIDEO UPLOADS (Admin forms send ONE file in the form field "file").
// Files are saved in the `uploads/` folder next to package.json, and server.js shows that folder at /uploads.
// Cloudinary can be enabled with backend env vars (see .env.example).
// the folder where files are saved (created if missing)
export const UPLOAD_DIR = path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = {
  "image/jpeg": { extensions: [".jpg", ".jpeg"], extension: ".jpg", resourceType: "image" },
  "image/png": { extensions: [".png"], extension: ".png", resourceType: "image" },
  "image/webp": { extensions: [".webp"], extension: ".webp", resourceType: "image" },
  "image/gif": { extensions: [".gif"], extension: ".gif", resourceType: "image" },
  "video/mp4": { extensions: [".mp4"], extension: ".mp4", resourceType: "video" },
  "video/webm": { extensions: [".webm"], extension: ".webm", resourceType: "video" },
};

function onlyAllowedTypes(req, file, cb) {
  const type = ALLOWED_TYPES[file.mimetype];
  const extension = path.extname(file.originalname).toLowerCase();
  if (type && type.extensions.includes(extension)) {
    cb(null, true);
  } else {
    cb(new HttpError(400, "Upload a matching JPG, PNG, WEBP, GIF, MP4 or WEBM file."));
  }
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: onlyAllowedTypes,
});

function hasValidSignature(file) {
  const bytes = file.buffer;
  switch (file.mimetype) {
    case "image/jpeg":
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case "image/webp":
      return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    case "image/gif":
      return bytes.length >= 6 && /^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6));
    case "video/mp4":
      return bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
    case "video/webm":
      return bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    default:
      return false;
  }
}

async function uploadToCloudinary(file, publicId) {
  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { folder: config.cloudinaryFolder, public_id: publicId, timestamp };
  const signatureBase = Object.keys(parameters)
    .sort()
    .map((key) => `${key}=${parameters[key]}`)
    .join("&");
  const signature = createHash("sha1")
    .update(signatureBase + config.cloudinaryApiSecret)
    .digest("hex");
  const form = new FormData();
  form.append("file", new Blob([file.buffer], { type: file.mimetype }), file.originalname);
  form.append("api_key", config.cloudinaryApiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", config.cloudinaryFolder);
  form.append("public_id", publicId);
  form.append("signature", signature);

  let response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudinaryCloudName)}/auto/upload`,
      { method: "POST", body: form }
    );
  } catch {
    throw new HttpError(502, "Could not reach Cloudinary. Please try again.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }
  if (!response.ok || !result?.secure_url || !result?.public_id) {
    console.error("Cloudinary upload failed:", result?.error?.message || response.status);
    throw new HttpError(502, "Cloudinary could not store this file.");
  }
  return { url: result.secure_url, publicId: result.public_id };
}

async function deleteFromCloudinary(publicId, resourceType) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBase = `public_id=${publicId}&timestamp=${timestamp}`;
  const signature = createHash("sha1")
    .update(signatureBase + config.cloudinaryApiSecret)
    .digest("hex");
  const form = new FormData();
  form.append("api_key", config.cloudinaryApiKey);
  form.append("timestamp", String(timestamp));
  form.append("public_id", publicId);
  form.append("signature", signature);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudinaryCloudName)}/${resourceType}/destroy`,
      { method: "POST", body: form }
    );
    const result = await response.json();
    if (!response.ok || !["ok", "not_found"].includes(result?.result)) {
      console.error("Could not clean up an unrecorded Cloudinary upload:", result?.result || response.status);
    }
  } catch (error) {
    console.error("Could not clean up an unrecorded Cloudinary upload:", error);
  }
}

export async function uploadFile(req, res) {
  if (!req.file) throw new HttpError(400, "No file was sent.");
  const type = ALLOWED_TYPES[req.file.mimetype];
  if (type.resourceType === "image" && req.file.size > 5 * 1024 * 1024) {
    throw new HttpError(413, "Images must be 5 MB or smaller.");
  }
  if (!hasValidSignature(req.file)) {
    throw new HttpError(400, "The uploaded file does not match its file type.");
  }

  const id = newId("IMG");
  const filename = `${id}${type.extension}`;
  let url;
  let publicId = "";
  let savedLocally = false;

  if (config.mediaStorageProvider === "cloudinary") {
    const uploaded = await uploadToCloudinary(req.file, id);
    url = uploaded.url;
    publicId = uploaded.publicId;
  } else {
    await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), req.file.buffer, { flag: "wx" });
    savedLocally = true;
    url = `${config.publicUrl}/uploads/${filename}`;
  }

  let asset;
  try {
    asset = await MediaAsset.create({
      id,
      url,
      filename: publicId || filename,
      originalName: path.basename(req.file.originalname).slice(0, 255),
      mimetype: req.file.mimetype,
      size: req.file.size,
      provider: config.mediaStorageProvider,
      resourceType: type.resourceType,
      publicId,
    });
  } catch (error) {
    if (savedLocally) {
      try {
        await fs.promises.unlink(path.join(UPLOAD_DIR, filename));
      } catch (cleanupError) {
        console.error("Could not remove an upload after its metadata save failed:", cleanupError);
      }
    } else if (publicId) {
      await deleteFromCloudinary(publicId, type.resourceType);
    }
    throw error;
  }
  res.status(201).json(asset);
}


const router = Router();

router.post("/", adminOnly, upload.single("file"), wrap(uploadFile));

export default router;
