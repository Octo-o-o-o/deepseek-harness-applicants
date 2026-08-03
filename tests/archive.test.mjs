import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const ROOT = process.cwd();
const read = (f) => JSON.parse(readFileSync(f, "utf8"));

const applicants = read("data/applicants.json");
const projects = read("data/projects.json");

function derivedCounts() {
  const projectRows = applicants.applicants.reduce(
    (n, d) => n + (d.representative_projects || []).length,
    0
  );
  const urls = new Set();
  for (const d of applicants.applicants) {
    for (const pr of d.representative_projects || []) {
      urls.add(pr.github_url.toLowerCase());
    }
  }
  const noProject = applicants.applicants.filter(
    (d) => !(d.representative_projects || []).length
  ).length;
  const missingGh = applicants.applicants.filter(
    (d) => (d.representative_projects || []).length && !d.github_username
  ).length;
  const notFound = projects.projects.filter(
    (p) => p.github_metrics?.status === "not_found"
  ).length;
  const unclassified = projects.projects.filter(
    (p) => (p.category || "unclassified") === "unclassified"
  ).length;
  const emptyDesc = projects.projects.filter((p) => !p.description).length;
  return {
    developers: applicants.applicants.length,
    projectRows,
    uniqueUrls: urls.size,
    withGh: applicants.applicants.filter((d) => d.github_username).length,
    withProjects: applicants.applicants.length - noProject,
    noProject,
    missingGh,
    notFound,
    unclassified,
    emptyDesc,
  };
}

const C = derivedCounts();

test("validate script passes", () => {
  const out = execFileSync(
    process.execPath,
    ["scripts/validate-archive.mjs"],
    { encoding: "utf8", cwd: ROOT }
  );
  const res = JSON.parse(out);
  assert.equal(res.ok, true, out);
});

test("canonical JSON invariants", () => {
  assert.equal(applicants.schema_version, "1.3.0");
  assert.equal(projects.schema_version, "1.3.0");
  assert.equal(
    projects.projects.length,
    C.projectRows,
    "projects index must mirror applicant project rows"
  );
  assert.ok(C.developers > 700, "snapshot should keep the full applicant set");
  assert.ok(C.uniqueUrls > 700, "snapshot should keep the full repo set");
  const ids = new Set(applicants.applicants.map((d) => d.developer_id));
  assert.equal(ids.size, C.developers, "developer_id must be unique");
  for (const pr of projects.projects) {
    assert.ok(ids.has(pr.developer_id), `bad link: ${pr.project_name}`);
  }
});

test("exports match canonical data", () => {
  const lines = (f) => readFileSync(f, "utf8").trim().split("\n").length;
  assert.equal(lines("exports/applicants.csv"), C.developers + 1);
  assert.equal(lines("exports/projects.csv"), C.uniqueUrls + 1);
  assert.equal(lines("exports/review-missing-github-id.csv"), C.missingGh + 1);
  assert.equal(lines("exports/review-no-project.csv"), C.noProject + 1);
  assert.equal(lines("exports/review-github-404.csv"), C.notFound + 1);
});

test("showcase package is fresh", () => {
  const stats = read("showcase/data/stats.json");
  assert.equal(stats.totals.developers, C.developers);
  assert.equal(stats.totals.with_projects, C.withProjects);
  assert.equal(stats.totals.project_rows, C.projectRows);
  assert.equal(stats.totals.unique_repos, C.uniqueUrls);
  assert.equal(stats.totals.with_github_username, C.withGh);
  assert.equal(
    stats.residual_gaps.missing_explicit_github_id_with_project,
    C.missingGh
  );
  assert.equal(stats.residual_gaps.no_project, C.noProject);
  assert.equal(stats.residual_gaps.github_404, C.notFound);
  assert.equal(stats.residual_gaps.empty_description, C.emptyDesc);
  assert.equal(stats.residual_gaps.unclassified, C.unclassified);
  const devs = read("showcase/data/developers.json");
  assert.equal(devs.count, C.developers);
  assert.equal(devs.developers.length, C.developers);
  const projs = read("showcase/data/projects.json");
  assert.equal(projs.count, C.uniqueUrls);
  assert.equal(projs.projects.length, C.uniqueUrls);
});

test("README residual-gap numbers are current", () => {
  const readme = readFileSync("README.md", "utf8");
  assert.ok(readme.includes(`**${C.missingGh}**`), "README missing-GH count");
  assert.ok(readme.includes(`**${C.noProject}**`), "README no-project count");
  assert.ok(readme.includes(`**${C.notFound}**`), "README 404 count");
  assert.ok(readme.includes(`**${C.unclassified}**`), "README unclassified");
});

test("raw X reply store is intact", () => {
  const raw = read("raw-data/x/replies.json");
  const keys = Object.keys(raw.replies || {});
  assert.equal(raw.count, keys.length);
  assert.equal(
    applicants.dataset.normalized_counts.x_replies_raw,
    keys.length
  );
});
