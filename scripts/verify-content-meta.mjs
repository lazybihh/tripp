// Proves the split content-meta modules still describe exactly the same editor fields as the
// original src/services/contentMeta.js (read from the main branch), key for key and in order.
// Run: node scripts/verify-content-meta.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

// The original module, taken from git so deleting the file cannot hide a difference.
const tempFile = path.join(os.tmpdir(), `content-meta-${process.pid}.mjs`);
fs.writeFileSync(tempFile, execFileSync("git", ["show", "main:src/services/contentMeta.js"], { cwd: root, encoding: "utf8" }));
const oldModule = await import(pathToFileURL(tempFile).href);
fs.rmSync(tempFile);
const oldMeta = oldModule.default;

const PAGES = [
  ["home", "homeMeta"],
  ["explore", "exploreMeta"],
  ["destinations", "destinationsMeta"],
  ["about", "aboutMeta"],
  ["faqs", "faqsMeta"],
  ["guides", "guidesMeta"],
  ["wishlist", "wishlistMeta"],
  ["contact", "contactMeta"],
];

const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

// 1. Every page file holds only its own page's fields, exactly as before.
const counts = {};
for (const [page, file] of PAGES) {
  const meta = (await import(pathToFileURL(path.join(root, `src/pages/admin/content/${file}.js`)).href)).default;
  counts[page] = Object.keys(meta).length;
  for (const [key, entry] of Object.entries(meta)) {
    check(entry.page === page, `${file}.js: "${key}" has page "${entry.page}", expected "${page}"`);
    check(JSON.stringify(entry) === JSON.stringify(oldMeta[key]), `${file}.js: "${key}" differs from the original`);
  }
}

// 2. Merging the page files reproduces the original default export for every page an editor uses:
// same keys, same order, same values. login/signup/navbar/footer have no editor page.
const DROPPED_PAGES = ["login", "signup", "navbar", "footer"];
const EXPECTED_TOTAL = 391;
const merged = (await import(pathToFileURL(path.join(root, "src/pages/admin/content/index.js")).href)).default;
const oldKeys = Object.keys(oldMeta);
const expectedKeys = oldKeys.filter((key) => !DROPPED_PAGES.includes(oldMeta[key].page));
const newKeys = Object.keys(merged);
check(JSON.stringify(expectedKeys) === JSON.stringify(newKeys), "merged keys or their order differ from the original (after dropping pages with no editor)");
for (const key of expectedKeys) {
  check(JSON.stringify(merged[key]) === JSON.stringify(oldMeta[key]), `merged "${key}" differs from the original`);
}
check(newKeys.length === EXPECTED_TOTAL, `merged has ${newKeys.length} keys, expected ${EXPECTED_TOTAL}`);
check(newKeys.every((key) => !DROPPED_PAGES.includes(merged[key].page)), "a page with no editor still has editor entries");

// 3. Dropping the editor metadata must not touch the content itself: every removed key is still
// a default in sharedDefaults.js.
const sharedDefaults = (await import(pathToFileURL(path.join(root, "src/services/sharedDefaults.js")).href)).default;
for (const key of oldKeys.filter((key) => DROPPED_PAGES.includes(oldMeta[key].page))) {
  check(key in sharedDefaults, `"${key}" has no editor entry but is also missing from sharedDefaults.js`);
}

// 4. contentPages now lives in AdminLayout and still lists the same pages.
const layout = read("src/pages/admin/AdminLayout.jsx");
const pagesMatch = layout.match(/export const contentPages = (\[[\s\S]*?\n\]);/);
check(Boolean(pagesMatch), "AdminLayout.jsx does not export contentPages");
if (pagesMatch) {
  const pages = new Function(`return (${pagesMatch[1]});`)();
  check(JSON.stringify(pages) === JSON.stringify(oldModule.contentPages), "contentPages differ from the original");
}

// 5. Each list limit is exported by the component that enforces it, with the original number.
const LIMITS = [
  ["src/components/TravelMood.jsx", "MOOD_LIMIT", "home.mood.moods"],
  ["src/components/PopularDestinations.jsx", "POPULAR_DESTINATIONS_LIMIT", "home.popular.destinations"],
  ["src/components/TravelTape.jsx", "TAPE_DESTINATIONS_LIMIT", "home.tape.destinations"],
  ["src/components/LittleDetours.jsx", "DETOURS_LIMIT", "home.detours.detours"],
  ["src/components/StayHighlights.jsx", "STAYS_LIMIT", "home.stays.stays"],
  ["src/components/TravelNotes.jsx", "NOTES_LIMIT", "home.notes.notes"],
  ["src/components/BeforeYouGo.jsx", "BEFORE_ITEMS_LIMIT", "home.before.beforeItems"],
  ["src/pages/Explore.jsx", "FEATURED_LIMIT", "explore.page.featured"],
];
for (const [file, name, key] of LIMITS) {
  const match = read(file).match(new RegExp(`export const ${name} = (\\d+);`));
  check(Boolean(match), `${file} does not export ${name}`);
  if (match) check(Number(match[1]) === oldModule.contentLimits[key], `${file}: ${name} is ${match[1]}, original limit for "${key}" is ${oldModule.contentLimits[key]}`);
}

if (failures.length) {
  console.error("Content meta verification FAILED:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}

console.log(`Content meta verification passed: ${newKeys.length} fields across ${PAGES.length} files, identical to the original and in the same order.`);
console.log(`Dropped with no admin editor: ${oldKeys.length - expectedKeys.length} fields (${DROPPED_PAGES.join(", ")}); all still present in sharedDefaults.js.`);
console.log("Per page: " + PAGES.map(([page]) => `${page} ${counts[page]}`).join(", "));
