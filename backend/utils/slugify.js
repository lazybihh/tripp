// "Hill Stations & Treks" -> "hill-stations-treks". Used for category ids.
// (The frontend has the same function in services/destinationService.js.)
export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "destination";
}
