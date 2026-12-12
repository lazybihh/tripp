// Snapshot of the Settings default as stored in memdb. Values AND key order are compared, so
// the stored document is checked as JSON text. Regenerate only after an intentional settings
// contract change, and review the exact added/changed fields.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installMemDb, resetMemDb, dump } from "./memdb.js";
import Settings, { defaultSettings } from "../models/Settings.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const snapshot = JSON.parse(fs.readFileSync(path.join(here, "plannerDefaultsSnapshot.json"), "utf8"));

installMemDb([Settings]);
resetMemDb();
// The same call config/defaultData.js makes when it seeds an empty database.
await Settings.create(structuredClone(defaultSettings));
const [stored] = dump("Settings");
delete stored._id;

assert.deepEqual(Object.keys(stored.plannerRules), snapshot.plannerRulesKeys, "plannerRules key order changed");

const actual = JSON.stringify(stored);
if (actual !== snapshot.documentJson) {
  let at = 0;
  while (at < actual.length && at < snapshot.documentJson.length && actual[at] === snapshot.documentJson[at]) at += 1;
  console.error(`Settings default snapshot mismatch at character ${at}`);
  console.error(`expected: …${snapshot.documentJson.slice(Math.max(0, at - 80), at + 120)}`);
  console.error(`actual  : …${actual.slice(Math.max(0, at - 80), at + 120)}`);
  process.exit(1);
}

console.log("Settings default snapshot passed (values and key order, stored in memdb).");
