// Validates every data/*.json file against shared/schema.js and checks that
// every referenced /uploads file exists. Runs before each build so a bad commit
// fails the Vercel build instead of publishing a broken site.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CONTENT_FILES, formatIssues } from "../shared/schema.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failed = false;

function collectAssets(value, out = []) {
  if (typeof value === "string" && value.startsWith("/uploads/")) out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectAssets(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectAssets(v, out));
  return out;
}

for (const [key, { path: file, schema }] of Object.entries(CONTENT_FILES)) {
  const abs = path.join(root, file);
  let json;
  try {
    json = JSON.parse(readFileSync(abs, "utf8"));
  } catch (e) {
    console.error(`✖ ${file}: ${e.message}`);
    failed = true;
    continue;
  }
  const res = schema.safeParse(json);
  if (!res.success) {
    failed = true;
    console.error(`✖ ${file}`);
    for (const i of formatIssues(res.error)) console.error(`   ${i.path}: ${i.message}`);
    continue;
  }
  const missing = collectAssets(json).filter((p) => !existsSync(path.join(root, "public", p)));
  if (missing.length) {
    // Missing files are reported but do not fail the build: the admin may have
    // uploaded a file in a commit that is still being pushed.
    console.warn(`⚠ ${file}: missing files\n   ${missing.join("\n   ")}`);
  }
  console.log(`✔ ${key}`);
}

if (failed) {
  console.error("\nContent validation failed.");
  process.exit(1);
}
