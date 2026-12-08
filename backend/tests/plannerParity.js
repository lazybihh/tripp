// Golden check for the planner rules copied in backend/utils/plannerRules.js and
// src/services/plannerService.js. It runs both copies on the same fixtures and compares every
// result with backend/tests/plannerGolden.json, so moving a function must not change behaviour.
// Run with --update only when a behaviour change is intended, then review the golden diff.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildCases } from "./plannerFixtures.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const goldenPath = path.join(here, "plannerGolden.json");
const load = (relative) => import(pathToFileURL(path.join(here, relative)).href);

const backend = await load("../utils/plannerRules.js");
const frontend = await load("../../src/services/plannerService.js");
const cases = buildCases();

// Dates are stored as "days from today" so the golden file stays valid on any later day.
const startOfToday = (() => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; })();
function normalize(value) {
  if (value instanceof Date) return { $dateOffsetDays: Math.round((value - startOfToday) / 86400000) };
  if (typeof value === "number" && !Number.isFinite(value)) return { $number: String(value) };
  if (value === undefined) return { $undefined: true };
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) out[key] = normalize(value[key]);
    return out;
  }
  return value;
}
const sortKeys = (value) => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) sorted[key] = sortKeys(value[key]);
    return sorted;
  }
  return value;
};
const canonical = (value) => JSON.stringify(sortKeys(value));
const shorten = (value) => {
  const text = JSON.stringify(value);
  return text.length > 200 ? text.slice(0, 200) + "…" : text;
};

// These two return today-relative YYYY-MM-DD strings; store them as an offset so the golden
// file does not go stale tomorrow.
const DATE_RESULT_FUNCTIONS = new Set(["getMinDate", "getMaxDate"]);
function run(api, testCase) {
  try {
    const args = structuredClone(testCase.args);
    const result = typeof api[testCase.fn] === "function" ? api[testCase.fn](...args) : api[testCase.fn];
    if (DATE_RESULT_FUNCTIONS.has(testCase.fn) && typeof result === "string" && /^\d{4}-\d{2}-\d{2}$/.test(result)) {
      return { $dateOffsetDays: Math.round((new Date(`${result}T00:00:00`) - startOfToday) / 86400000) };
    }
    return normalize(result);
  } catch (error) {
    return normalize({ $threw: { name: error.name, status: error.status, message: String(error.message).split("\n")[0] } });
  }
}

// Re-recording the golden file is deliberately awkward: it needs both the flag and an env opt-in.
const update = process.argv.includes("--update") && process.env.ALLOW_GOLDEN_UPDATE === "1";
const results = cases.map((testCase) => {
  const be = run(backend, testCase);
  const fe = run(frontend, testCase);
  return { testCase, be, fe, same: canonical(be) === canonical(fe) };
});

if (update) {
  const golden = { version: 1, cases: {} };
  for (const { testCase, be, fe, same } of results) {
    golden.cases[testCase.id] = same
      ? { fn: testCase.fn, value: be }
      : { fn: testCase.fn, backend: be, frontend: fe };
  }
  fs.writeFileSync(goldenPath, JSON.stringify(golden) + "\n");
  const different = results.filter((result) => !result.same).length;
  console.log(`Golden written: ${results.length} cases (${different} with two different contracts).`);
  process.exit(0);
}

if (!fs.existsSync(goldenPath)) {
  console.error("Missing backend/tests/plannerGolden.json (read-only; deliberate re-record needs ALLOW_GOLDEN_UPDATE=1).");
  process.exit(1);
}
const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8"));
const known = golden.cases || {};
const mismatches = [];
let identical = 0;
let differing = 0;

for (const { testCase, be, fe, same } of results) {
  const record = known[testCase.id];
  if (!record) {
    mismatches.push({ id: testCase.id, fn: testCase.fn, side: "golden", expected: "a recorded case", actual: "missing" });
    continue;
  }
  if (record.value !== undefined) {
    identical += 1;
    if (canonical(be) !== canonical(record.value)) mismatches.push({ id: testCase.id, fn: testCase.fn, side: "backend", expected: record.value, actual: be });
    if (canonical(fe) !== canonical(record.value)) mismatches.push({ id: testCase.id, fn: testCase.fn, side: "frontend", expected: record.value, actual: fe });
  } else {
    differing += 1;
    if (canonical(be) !== canonical(record.backend)) mismatches.push({ id: testCase.id, fn: testCase.fn, side: "backend", expected: record.backend, actual: be });
    if (canonical(fe) !== canonical(record.frontend)) mismatches.push({ id: testCase.id, fn: testCase.fn, side: "frontend", expected: record.frontend, actual: fe });
  }
  if (same !== (record.value !== undefined)) {
    mismatches.push({ id: testCase.id, fn: testCase.fn, side: "both", expected: record.value !== undefined ? "same result" : "two contracts", actual: same ? "same result" : "two contracts" });
  }
}

const currentIds = new Set(cases.map((testCase) => testCase.id));
for (const id of Object.keys(known)) {
  if (!currentIds.has(id)) mismatches.push({ id, fn: known[id].fn, side: "golden", expected: "no stale entries", actual: "case no longer exists" });
}
const duplicates = cases.length - currentIds.size;

console.log(`Planner golden check: ${cases.length} cases, ${identical} identical on both sides, ${differing} with two intentional contracts.`);
if (mismatches.length) {
  console.error(`\n${mismatches.length} mismatch(es):\n`);
  for (const mismatch of mismatches.slice(0, 12)) {
    console.error(`--- ${mismatch.id} (${mismatch.fn}) [${mismatch.side}]`);
    console.error(`  expected: ${shorten(mismatch.expected)}`);
    console.error(`  actual  : ${shorten(mismatch.actual)}`);
  }
  if (mismatches.length > 12) console.error(`… and ${mismatches.length - 12} more.`);
  process.exit(1);
}
if (duplicates) {
  console.error(`\n${duplicates} duplicate case id(s).`);
  process.exit(1);
}
console.log("Every result matches backend/tests/plannerGolden.json.");
