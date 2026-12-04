// uploadService.js — media upload for admin editors (images and videos).
// Server mode: the file is sent to POST /api/uploads and the returned URL is used.
// Local mode: the file is turned into a data URL and kept in the browser (small files only).
import { API_MODE, api } from "./api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"];
const TYPE_ERROR = "Only JPG, PNG, WEBP, GIF, MP4 or WEBM files are allowed.";

export const uploadService = {
  async uploadFile(file) {
    if (API_MODE) {
      if (!ALLOWED_TYPES.includes(file.type)) throw new Error(TYPE_ERROR);
      const maxSize = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
      if (file.size > maxSize) {
        throw new Error(file.type.startsWith("video/") ? "Videos must be 50 MB or smaller." : "Images must be 5 MB or smaller.");
      }
      const formData = new FormData();
      formData.append("file", file);
      // BACKEND CALL: POST /api/uploads  -> server/routes/uploads.js (the answer is { url })
      const uploaded = await api("/uploads", { method: "POST", formData });
      if (typeof uploaded?.url !== "string" || !uploaded.url) {
        throw new Error("The server did not return a media URL.");
      }
      return uploaded.url;
    }
    if (!ALLOWED_TYPES.includes(file.type)) throw new Error(TYPE_ERROR);
    return new Promise((resolve, reject) => {
      if (file.size > 1500000) {
        reject(new Error("This file is too big to store in the browser (max 1.5 MB). Paste a link instead - real uploads come with the backend."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read the file."));
      reader.readAsDataURL(file);
    });
  },
};

export default uploadService;
