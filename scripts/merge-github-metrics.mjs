#!/usr/bin/env node
/**
 * Merge raw-data/github/repos-snapshot.json into applicants.json + projects.json.
 * Adds github_metrics snapshot fields; does not invent github_username from owners.
 * Bumps schema_version to 1.1.0.
 */
import { readFileSync, writeFileSync } from "fs";

const applicants = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const projects = JSON.parse(readFileSync("data/projects.json", "utf8"));
const snap = JSON.parse(
  readFileSync("raw-data/github/repos-snapshot.json", "utf8")
);

function parseRepo(url) {
  if (!url) return null;
  const m = String(url).match(/github\.com\/([^\/\?#]+)\/([^\/\?#]+)/i);
  if (!m) return null;
  return `${m[1]}/${m[2].replace(/\.git$/i, "")}`.toLowerCase();
}

function metricsFor(url) {
  const key = parseRepo(url);
  if (!key) return null;
  const r = snap.repos[key];
  if (!r) return null;
  if (r.status === "ok") {
    return {
      status: "ok",
      captured_at: snap.captured_at,
      full_name: r.full_name,
      html_url: r.html_url,
      description: r.description,
      stargazers_count: r.stargazers_count,
      forks_count: r.forks_count,
      created_at: r.created_at,
      pushed_at: r.pushed_at,
      updated_at: r.updated_at,
      language: r.language,
      archived: r.archived,
      owner_login: r.owner_login,
      topics: r.topics || [],
      license: r.license,
      homepage: r.homepage,
    };
  }
  return {
    status: r.status,
    captured_at: snap.captured_at,
    full_name: r.full_name || key,
    error: r.error || null,
  };
}

function enrichProject(pr) {
  const metrics = metricsFor(pr.github_url || pr.github);
  if (!metrics) return pr;
  // Prefer live GitHub description when source description is empty/null
  const description =
    pr.description ||
    (metrics.status === "ok" ? metrics.description : null) ||
    null;
  return { ...pr, description, github_metrics: metrics };
}

let projectMetricOk = 0;
let projectMetricMissing = 0;

applicants.schema_version = "1.1.0";
applicants.dataset = {
  ...applicants.dataset,
  github_metrics_snapshot: {
    captured_at: snap.captured_at,
    source: snap.source,
    stats: snap.stats,
  },
};

for (const d of applicants.applicants) {
  d.representative_projects = (d.representative_projects || []).map((pr) => {
    const e = enrichProject(pr);
    if (e.github_metrics?.status === "ok") projectMetricOk++;
    else projectMetricMissing++;
    return e;
  });
}

applicants.unresolved_submissions = (applicants.unresolved_submissions || []).map(
  (pr) => {
    const e = enrichProject(pr);
    return e;
  }
);

projects.schema_version = "1.1.0";
projects.dataset = {
  ...projects.dataset,
  github_metrics_snapshot: {
    captured_at: snap.captured_at,
    source: snap.source,
    stats: snap.stats,
  },
};

projects.projects = (projects.projects || []).map((pr) => {
  const e = enrichProject(pr);
  // normalize field name github vs github_url
  return e;
});

projects.unlinked_project_mentions = (
  projects.unlinked_project_mentions || []
).map((pr) => enrichProject(pr));

writeFileSync("data/applicants.json", JSON.stringify(applicants, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(projects, null, 2) + "\n");

console.log(
  JSON.stringify(
    {
      schema_version: "1.1.0",
      projectMetricOk,
      projectMetricMissing,
      unresolved: applicants.unresolved_submissions.length,
      unlinked: projects.unlinked_project_mentions.length,
      snap: snap.stats,
    },
    null,
    2
  )
);
