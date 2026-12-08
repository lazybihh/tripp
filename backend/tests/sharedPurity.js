// Guard: everything under shared/ must stay runtime-agnostic so the frontend bundle and the
// backend can both import it. No database/HTTP/UI libraries and no reaching into either app.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const sharedRoot = path.resolve(here, "../../shared");
const banned = [
  { label: "mongoose", test: (specifier) => /^mongoose(\/|$)/.test(specifier) },
  { label: "express", test: (specifier) => /^express(\/|$)/.test(specifier) },
  { label: "react", test: (specifier) => /^react(\/|$)/.test(specifier) },
  { label: "HttpError", test: (specifier) => /HttpError/.test(specifier) },
  { label: "backend/", test: (specifier) => /(^|\/)backend(\/|$)/.test(specifier) },
  { label: "src/", test: (specifier) => /(^|\/)src(\/|$)/.test(specifier) },
];

function filesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(full);
    return /\.(js|jsx|mjs|cjs)$/.test(entry.name) ? [full] : [];
  });
}

const importsOf = (text) => {
  const specifiers = [];
  const patterns = [
    /(?:^|[^.\w$])import\s+(?:[\w*{}\s,]+?\s+from\s+)?["']([^"']+)["']/g,
    /(?:^|[^.\w$])import\s*\(\s*["']([^"']+)["']\s*\)/g,
    /(?:^|[^.\w$])require\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) specifiers.push(match[1]);
  }
  return specifiers;
};

const offences = [];
for (const file of filesIn(sharedRoot)) {
  const text = fs.readFileSync(file, "utf8");
  for (const specifier of importsOf(text)) {
    for (const rule of banned) {
      if (rule.test(specifier)) offences.push(`${path.relative(sharedRoot, file)} imports "${specifier}" (${rule.label})`);
    }
  }
}

if (offences.length) {
  console.error("shared/ purity check failed:");
  for (const offence of offences) console.error("  " + offence);
  process.exit(1);
}
console.log(`Shared purity passed: ${filesIn(sharedRoot).length} file(s) under shared/ import no mongoose, express, react, HttpError, backend or src.`);
