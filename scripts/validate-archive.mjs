#!/usr/bin/env node
/**
 * Lightweight archive validation (no external deps).
 * Exit 1 on hard failures.
 */
import { readFileSync, readdirSync, existsSync } from "fs";

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}

let a;
try {
  a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
} catch (e) {
  console.error("Cannot parse data/applicants.json", e.message);
  process.exit(1);
}
let p;
try {
  p = JSON.parse(readFileSync("data/projects.json", "utf8"));
} catch (e) {
  console.error("Cannot parse data/projects.json", e.message);
  process.exit(1);
}

if (!a.schema_version) fail("missing schema_version");
if (!Array.isArray(a.applicants)) fail("applicants not array");
if (!Array.isArray(p.projects)) fail("projects not array");

const ids = new Set();
for (const d of a.applicants) {
  if (!d.developer_id) fail("applicant missing developer_id");
  if (!d.x_username) fail(`missing x_username for ${d.developer_id}`);
  if (ids.has(d.developer_id)) fail(`duplicate developer_id ${d.developer_id}`);
  ids.add(d.developer_id);
  if (!Array.isArray(d.representative_projects))
    fail(`${d.developer_id} projects not array`);
  for (const pr of d.representative_projects || []) {
    if (!pr.github_url) fail(`${d.developer_id} project missing github_url`);
    if (!pr.name) warn(`${d.developer_id} project missing name`);
  }
}

const devIds = ids;
for (const pr of p.projects) {
  if (!devIds.has(pr.developer_id))
    fail(`project ${pr.project_name} bad developer_id ${pr.developer_id}`);
}

// pages
if (existsSync("developers")) {
  const pages = readdirSync("developers").filter(
    (f) => f.endsWith(".md") && f !== "README.md"
  );
  const expected = new Set(a.applicants.map((d) => `x-${d.x_username}.md`));
  const orphan = pages.filter((f) => !expected.has(f));
  const missing = [...expected].filter((f) => !pages.includes(f));
  if (orphan.length) fail(`orphan developer pages: ${orphan.length}`);
  if (missing.length) fail(`missing developer pages: ${missing.length}`);
  if (pages.length !== a.applicants.length)
    warn(
      `page count ${pages.length} != applicants ${a.applicants.length}`
    );
}

// schema shape checks for 1.3 fields
const sample = a.applicants[0];
if (sample && !("intent" in sample))
  warn("intent field missing (run offline-enhance.mjs)");

console.log(
  JSON.stringify(
    {
      ok: errors.length === 0,
      applicants: a.applicants.length,
      projects: p.projects.length,
      schema_version: a.schema_version,
      errors,
      warnings,
    },
    null,
    2
  )
);
process.exit(errors.length ? 1 : 0);
