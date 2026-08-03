#!/usr/bin/env node
/**
 * Archive validation (no external deps).
 *
 * Checks, beyond JSON shape:
 *  - controlled-vocabulary enums (intent / identity / role / category / status)
 *  - applicants.json <-> projects.json <-> developers pages linkage
 *  - raw-data/x/replies.json count vs normalized counts
 *  - GitHub snapshot stats vs attached github_metrics
 *  - exports/*.csv row counts vs canonical data
 *  - showcase/data/*.json freshness vs canonical data
 *  - docs/analysis/consistency-check.json vs computed values
 *
 * Exit 1 on hard failures.
 */
import { readFileSync, readdirSync, existsSync } from "fs";

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

function readJSON(path, { optional = false } = {}) {
  try {
    if (!existsSync(path)) {
      if (optional) return null;
      fail(`missing file: ${path}`);
      return null;
    }
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    fail(`cannot read/parse ${path}: ${e.message}`);
    return null;
  }
}

function repoKey(url) {
  const m = String(url || "").match(/github\.com\/([^/?#]+)\/([^/?#]+)/i);
  if (!m) return null;
  return `${m[1]}/${m[2].replace(/\.git$/i, "")}`.toLowerCase();
}

const INTENTS = [
  "strong_application",
  "application",
  "profile_only",
  "interest_only",
  "noise_or_comment",
  "bot",
  "unknown",
];
const CONFIDENCES = ["high", "medium", "low"];
const IDENTITIES = ["explicit", "mapped", "unconfirmed", "bot"];
const ROLES = [
  "likely_owner",
  "org_repo",
  "org_repo_submitter",
  "self_reported_contributor",
  "non_owner_link",
  "fork",
  "unknown",
];
const RELEVANCE = ["high", "medium", "low_weak_tie", "unclear"];
const CATEGORIES = [
  "agent-harness",
  "agent-orchestration",
  "agent-client",
  "agent-workspace",
  "coding-agent",
  "creative-tools",
  "developer-tools",
  "domain-application",
  "education",
  "infrastructure",
  "memory-context",
  "research-evaluation",
  "research-tools",
  "security-governance",
  "skills",
  "tooling-automation",
  "other",
  "unclassified",
];
const CATEGORY_CONFIDENCE = ["source_explicit", "source_keyword", "unclassified"];
const METRIC_STATUS = ["ok", "not_found", "error"];

const a = readJSON("data/applicants.json");
const p = readJSON("data/projects.json");

if (a && p) {
  // --- root shape ---
  if (a.schema_version !== "1.3.0") fail(`unexpected schema_version ${a.schema_version}`);
  if (a.schema_version !== p.schema_version)
    fail("applicants/projects schema_version mismatch");
  if (!Array.isArray(a.applicants)) fail("applicants not array");
  if (!Array.isArray(a.unresolved_submissions)) fail("unresolved_submissions not array");
  if (!Array.isArray(p.projects)) fail("projects not array");
  if (!Array.isArray(p.unlinked_project_mentions))
    fail("unlinked_project_mentions not array");

  // --- applicants ---
  const ids = new Set();
  let projectRows = 0;
  let withProjects = 0;
  let withGh = 0;
  const allUrls = new Set();
  const urlsPerDev = new Map();
  let missingGhWithProject = 0;
  let noProject = 0;

  for (const d of a.applicants) {
    if (!d.developer_id) fail("applicant missing developer_id");
    else if (ids.has(d.developer_id)) fail(`duplicate developer_id ${d.developer_id}`);
    ids.add(d.developer_id);
    if (!d.x_username) fail(`${d.developer_id} missing x_username`);
    if (!Array.isArray(d.representative_projects))
      fail(`${d.developer_id} representative_projects not array`);
    if (!INTENTS.includes(d.intent))
      fail(`${d.developer_id} bad intent ${d.intent}`);
    if (!CONFIDENCES.includes(d.intent_confidence))
      fail(`${d.developer_id} bad intent_confidence ${d.intent_confidence}`);
    if (!IDENTITIES.includes(d.identity_confidence))
      fail(`${d.developer_id} bad identity_confidence ${d.identity_confidence}`);
    if (!d.identity_basis) warn(`${d.developer_id} missing identity_basis`);

    if (d.github_username) {
      withGh++;
      if (d.github_profile_url !== `https://github.com/${d.github_username}`)
        warn(`${d.developer_id} github_profile_url inconsistent`);
    }
    if (d.representative_projects.length) {
      withProjects++;
      if (!d.github_username) missingGhWithProject++;
    } else {
      noProject++;
    }

    const seen = new Set();
    for (const pr of d.representative_projects || []) {
      projectRows++;
      if (!pr.github_url) fail(`${d.developer_id} project missing github_url`);
      if (!pr.name) warn(`${d.developer_id} project missing name`);
      const key = (pr.github_url || "").toLowerCase();
      allUrls.add(key);
      if (seen.has(key))
        warn(`${d.developer_id} duplicate project URL ${pr.github_url}`);
      seen.add(key);
      urlsPerDev.set(d.developer_id, (urlsPerDev.get(d.developer_id) || 0) + 1);
      if (!CATEGORIES.includes(pr.category))
        fail(`${d.developer_id} bad category ${pr.category}`);
      if (!CATEGORY_CONFIDENCE.includes(pr.category_confidence))
        fail(`${d.developer_id} bad category_confidence ${pr.category_confidence}`);
      if (!ROLES.includes(pr.project_role))
        fail(`${d.developer_id} bad project_role ${pr.project_role}`);
      if (!CONFIDENCES.includes(pr.project_role_confidence))
        fail(`${d.developer_id} bad project_role_confidence ${pr.project_role_confidence}`);
      if (!RELEVANCE.includes(pr.harness_relevance))
        fail(`${d.developer_id} bad harness_relevance ${pr.harness_relevance}`);
      if (typeof pr.deepseek_native !== "boolean")
        fail(`${d.developer_id} deepseek_native not boolean`);
      const m = pr.github_metrics;
      if (m && !METRIC_STATUS.includes(m.status))
        fail(`${d.developer_id} bad metric status ${m.status}`);
      if (
        m?.owner_login &&
        pr.repo_owner_hint &&
        m.owner_login.toLowerCase() !== String(pr.repo_owner_hint).toLowerCase()
      )
        warn(`${d.developer_id} repo_owner_hint != metrics.owner_login`);
    }
  }

  // --- projects index linkage ---
  let badLinks = 0;
  let notFound = 0;
  let unclassified = 0;
  let emptyDesc = 0;
  let orgRepos = 0;
  let forks = 0;
  for (const pr of p.projects) {
    if (!ids.has(pr.developer_id)) {
      fail(`project ${pr.project_name} bad developer_id ${pr.developer_id}`);
      badLinks++;
    }
    if (pr.github_metrics?.status === "not_found") notFound++;
    if ((pr.category || "unclassified") === "unclassified") unclassified++;
    if (!pr.description) emptyDesc++;
    if (pr.github_metrics?.owner_type === "Organization") orgRepos++;
    if (pr.github_metrics?.fork) forks++;
  }
  if (badLinks) fail(`${badLinks} bad project->developer links`);

  // --- normalized_counts vs computed ---
  const nc = a.dataset?.normalized_counts || {};
  const expect = {
    developers: a.applicants.length,
    project_records: projectRows,
    with_github_username: withGh,
    with_projects: withProjects,
    unique_project_urls: allUrls.size,
    unresolved_submissions: a.unresolved_submissions.length,
    unlinked_project_mentions: p.unlinked_project_mentions.length,
  };
  for (const [k, v] of Object.entries(expect)) {
    if (nc[k] !== undefined && nc[k] !== v)
      fail(`normalized_counts.${k} = ${nc[k]}, computed ${v}`);
  }

  // --- raw X replies ---
  const xRaw = readJSON("raw-data/x/replies.json", { optional: true });
  if (xRaw) {
    const replyKeys = Object.keys(xRaw.replies || {});
    if (xRaw.count !== replyKeys.length)
      fail(`replies.json count ${xRaw.count} != keys ${replyKeys.length}`);
    if (nc.x_replies_raw !== undefined && nc.x_replies_raw !== replyKeys.length)
      fail(`x_replies_raw ${nc.x_replies_raw} != replies.json ${replyKeys.length}`);
  }

  // --- GitHub snapshot vs attached metrics (unique-repo semantics) ---
  const snap = readJSON("raw-data/github/repos-snapshot.json", { optional: true });
  if (snap) {
    const snapKeys = new Set(Object.keys(snap.repos || {}));
    const seen = new Set();
    for (const pr of p.projects) {
      const key = repoKey(pr.github);
      if (!key) {
        warn(`cannot parse repo key for ${pr.project_name}`);
        continue;
      }
      seen.add(key);
      const entry = snap.repos[key];
      const st = pr.github_metrics?.status;
      if (!entry) {
        fail(`project ${pr.project_name}: ${key} missing from GitHub snapshot`);
      } else if (st && entry.status !== st) {
        fail(
          `project ${pr.project_name}: snapshot ${entry.status} != attached ${st}`
        );
      }
    }
    const extras = [...snapKeys].filter((k) => !seen.has(k));
    if (extras.length)
      warn(
        `${extras.length} snapshot repo(s) not attached to any project row ` +
          `(evidence layer may hold unlinked/renamed repos): ${extras
            .slice(0, 5)
            .join(", ")}`
      );
  }

  // --- developer pages ---
  if (existsSync("developers")) {
    const pages = readdirSync("developers").filter(
      (f) => f.endsWith(".md") && f !== "README.md"
    );
    const expected = new Set(a.applicants.map((d) => `x-${d.x_username}.md`));
    const orphan = pages.filter((f) => !expected.has(f));
    const missing = [...expected].filter((f) => !pages.includes(f));
    if (orphan.length) fail(`orphan developer pages: ${orphan.length}`);
    if (missing.length) fail(`missing developer pages: ${missing.length}`);
    if (!existsSync("developers/README.md")) fail("missing developers/README.md");
  }

  // --- exports row counts ---
  const csvLines = (f) => {
    if (!existsSync(f)) {
      fail(`missing export ${f}`);
      return -1;
    }
    return readFileSync(f, "utf8").trim().split("\n").length;
  };
  const checks = [
    ["exports/applicants.csv", a.applicants.length + 1],
    ["exports/projects.csv", allUrls.size + 1],
    ["exports/review-missing-github-id.csv", missingGhWithProject + 1],
    ["exports/review-no-project.csv", noProject + 1],
    ["exports/review-github-404.csv", notFound + 1],
    ["exports/anomaly-org-repos.csv", orgRepos + 1],
    ["exports/anomaly-forks.csv", forks + 1],
  ];
  for (const [f, expected] of checks) {
    const n = csvLines(f);
    if (n >= 0 && n !== expected) fail(`${f} rows ${n}, expected ${expected}`);
  }

  // --- showcase freshness ---
  const stats = readJSON("showcase/data/stats.json", { optional: true });
  if (stats) {
    const t = stats.totals || {};
    const r = stats.residual_gaps || {};
    const show = [
      ["totals.developers", t.developers, a.applicants.length],
      ["totals.with_projects", t.with_projects, withProjects],
      ["totals.project_rows", t.project_rows, projectRows],
      ["totals.unique_repos", t.unique_repos, allUrls.size],
      ["totals.with_github_username", t.with_github_username, withGh],
      ["residual.missing_explicit_github_id_with_project", r.missing_explicit_github_id_with_project, missingGhWithProject],
      ["residual.no_project", r.no_project, noProject],
      ["residual.github_404", r.github_404, notFound],
      ["residual.empty_description", r.empty_description, emptyDesc],
      ["residual.unclassified", r.unclassified, unclassified],
    ];
    for (const [label, got, want] of show) {
      if (got !== undefined && got !== want)
        fail(`showcase stats ${label} = ${got}, expected ${want}`);
    }
    const devs = readJSON("showcase/data/developers.json", { optional: true });
    if (devs) {
      if (devs.count !== a.applicants.length)
        fail(`showcase developers count ${devs.count}`);
      if (devs.developers?.length !== a.applicants.length)
        fail(`showcase developers inner length ${devs.developers?.length}`);
    }
    const projs = readJSON("showcase/data/projects.json", { optional: true });
    if (projs) {
      if (projs.count !== allUrls.size) fail(`showcase projects count ${projs.count}`);
      if (projs.projects?.length !== allUrls.size)
        fail(`showcase projects inner length ${projs.projects?.length}`);
    }
  }

  // --- consistency-check.json ---
  const cc = readJSON("docs/analysis/consistency-check.json", { optional: true });
  if (cc) {
    const pages = existsSync("developers")
      ? readdirSync("developers").filter(
          (f) => f.endsWith(".md") && f !== "README.md"
        ).length
      : -1;
    const want = {
      applicants: a.applicants.length,
      project_rows: projectRows,
      unique_urls: allUrls.size,
      developer_md_files: pages,
      orphan_md_pages: 0,
      missing_md_pages: 0,
      bad_project_developer_links: 0,
    };
    for (const [k, v] of Object.entries(want)) {
      if (cc[k] !== undefined && cc[k] !== v)
        fail(`consistency-check ${k} = ${cc[k]}, expected ${v}`);
    }
  }
}

console.log(
  JSON.stringify(
    {
      ok: errors.length === 0,
      applicants: a?.applicants?.length ?? null,
      projects: p?.projects?.length ?? null,
      schema_version: a?.schema_version ?? null,
      errors,
      warnings,
    },
    null,
    2
  )
);
process.exit(errors.length ? 1 : 0);
