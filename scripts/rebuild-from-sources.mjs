#!/usr/bin/env node
/**
 * Rebuild / update applicants from:
 * 1. Existing applicants.json (base)
 * 2. raw-data/appendix-a-parsed.json (x handle + repo links)
 * 3. raw-data/x-replies.json (new replies with text)
 * 4. raw-data/github-repos-snapshot.json (metrics)
 *
 * Extracts github_username from reply text patterns when explicit.
 * Adds new developers found only in x-replies.
 * Regenerates developers/*.md index.
 */
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  existsSync,
} from "fs";
import { join } from "path";

const applicants = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const projectsIdx = JSON.parse(readFileSync("data/projects.json", "utf8"));
const snap = JSON.parse(
  readFileSync("raw-data/github-repos-snapshot.json", "utf8")
);
const xReplies = existsSync("raw-data/x-replies.json")
  ? JSON.parse(readFileSync("raw-data/x-replies.json", "utf8"))
  : { replies: {} };

function parseRepo(url) {
  if (!url) return null;
  const m = String(url).match(
    /github\.com\/([A-Za-z0-9_.-]+)(?:\/([A-Za-z0-9_.-]+))?/i
  );
  if (!m) return null;
  const owner = m[1];
  const repo = m[2] ? m[2].replace(/\.git$/i, "") : null;
  // skip non-repo paths
  if (
    repo &&
    ["commits", "issues", "pulls", "tree", "blob", "actions", "settings"].includes(
      repo
    )
  )
    return { owner, repo: null, profile_only: true };
  return { owner, repo, profile_only: !repo };
}

function metricsFor(owner, repo) {
  if (!owner || !repo) return null;
  const key = `${owner}/${repo}`.toLowerCase();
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

function extractFromText(text) {
  if (!text) return { github_username: null, repos: [], profiles: [] };
  const github_ids = [];
  const patterns = [
    /GitHub\s*I[Dd]\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /Github\s*id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /GitHub\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})(?!\s*[:/])/gi,
    /我的id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /\bID\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text))) {
      const id = m[1];
      if (!["http", "https", "www"].includes(id.toLowerCase()))
        github_ids.push(id);
    }
  }
  const repos = [];
  const profiles = [];
  const urlRe =
    /https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)(?:\/([A-Za-z0-9_.-]+))?/gi;
  let m;
  while ((m = urlRe.exec(text))) {
    const owner = m[1];
    let repo = m[2] ? m[2].replace(/\.git$/i, "") : null;
    if (
      repo &&
      ["commits", "issues", "pulls", "tree", "blob", "actions"].includes(repo)
    )
      repo = null;
    if (repo) repos.push({ owner, repo, url: `https://github.com/${owner}/${repo}` });
    else profiles.push({ owner, url: `https://github.com/${owner}` });
  }
  return {
    github_username: github_ids[0] || null,
    github_ids: [...new Set(github_ids)],
    repos,
    profiles,
  };
}

function ensureDev(map, username, extra = {}) {
  const key = username.toLowerCase();
  if (!map.has(key)) {
    map.set(key, {
      developer_id: `x:${username}`,
      x_username: username,
      github_username: extra.github_username || null,
      github_profile_url: extra.github_username
        ? `https://github.com/${extra.github_username}`
        : null,
      name: extra.name || null,
      bio: extra.bio || null,
      background: null,
      representative_projects: [],
      notes: extra.notes || [],
      source: extra.source || {
        origin: "DeepSeek Harness Early Access X post",
        reference: {
          document: "raw-data/x-replies.json",
          section: "live replies",
        },
        x_post_url: "https://x.com/tianyi/status/2083519855203078320",
        captured_at: new Date().toISOString().slice(0, 10),
        identity_status: "x_only",
      },
      reply_ids: [],
    });
  }
  const d = map.get(key);
  if (extra.github_username && !d.github_username) {
    d.github_username = extra.github_username;
    d.github_profile_url = `https://github.com/${extra.github_username}`;
    d.source.identity_status = "github_mapped";
  }
  if (extra.name && !d.name) d.name = extra.name;
  return d;
}

function addProject(dev, { name, github_url, description, category }) {
  const exists = (dev.representative_projects || []).some(
    (p) =>
      (p.github_url || "").toLowerCase() === github_url.toLowerCase() ||
      p.name === name
  );
  if (exists) return;
  const parsed = parseRepo(github_url);
  const metrics =
    parsed && parsed.repo
      ? metricsFor(parsed.owner, parsed.repo)
      : null;
  dev.representative_projects.push({
    name: name || (parsed ? `${parsed.owner}/${parsed.repo}` : github_url),
    github_url,
    description:
      description ||
      (metrics?.status === "ok" ? metrics.description : null) ||
      null,
    category: category || "unclassified",
    source: {
      document: "raw-data/x-replies.json",
      section: "live replies",
    },
    ...(metrics ? { github_metrics: metrics } : {}),
  });
}

// --- Build map from existing applicants ---
const map = new Map();
for (const d of applicants.applicants) {
  const copy = JSON.parse(JSON.stringify(d));
  copy.reply_ids = copy.reply_ids || [];
  map.set(d.x_username.toLowerCase(), copy);
}

// --- Merge x-replies ---
let newFromReplies = 0;
for (const [id, r] of Object.entries(xReplies.replies || {})) {
  if (!r.username) continue;
  const extracted = extractFromText(r.text || "");
  const was = map.has(r.username.toLowerCase());
  const dev = ensureDev(map, r.username, {
    github_username: extracted.github_username,
    name: r.name || null,
    notes: ["Discovered/updated from live X reply crawl."],
    source: {
      origin: "DeepSeek Harness Early Access X post",
      reference: {
        document: "raw-data/x-replies.json",
        section: "live replies",
        reply_id: id,
      },
      x_post_url: "https://x.com/tianyi/status/2083519855203078320",
      reply_url: `https://x.com/${r.username}/status/${id}`,
      captured_at: new Date().toISOString().slice(0, 10),
      identity_status: extracted.github_username
        ? "github_mapped"
        : "x_only",
    },
  });
  if (!was) newFromReplies++;
  if (!dev.reply_ids.includes(id)) dev.reply_ids.push(id);
  // fill github from extraction
  if (extracted.github_username && !dev.github_username) {
    dev.github_username = extracted.github_username;
    dev.github_profile_url = `https://github.com/${extracted.github_username}`;
  }
  for (const repo of extracted.repos) {
    addProject(dev, {
      name: `${repo.owner}/${repo.repo}`,
      github_url: repo.url,
      description: null,
      category: "unclassified",
    });
  }
}

// --- Re-attach metrics for all projects (in case snapshot updated) ---
for (const dev of map.values()) {
  for (const pr of dev.representative_projects || []) {
    const parsed = parseRepo(pr.github_url);
    if (!parsed?.repo) continue;
    const metrics = metricsFor(parsed.owner, parsed.repo);
    if (metrics) {
      pr.github_metrics = metrics;
      if (!pr.description && metrics.status === "ok")
        pr.description = metrics.description;
    }
  }
}

// --- Collect repos needing fetch ---
const needFetch = new Set();
for (const dev of map.values()) {
  for (const pr of dev.representative_projects || []) {
    const parsed = parseRepo(pr.github_url);
    if (!parsed?.repo) continue;
    const key = `${parsed.owner}/${parsed.repo}`.toLowerCase();
    if (!snap.repos[key]) needFetch.add(`${parsed.owner}/${parsed.repo}`);
  }
}

// --- Sort applicants ---
const list = [...map.values()].sort((a, b) =>
  a.x_username.localeCompare(b.x_username, "en", { sensitivity: "base" })
);

// stats
const projectRecords = list.reduce(
  (s, d) => s + (d.representative_projects?.length || 0),
  0
);
const withGh = list.filter((d) => d.github_username).length;
const withProjects = list.filter(
  (d) => (d.representative_projects || []).length > 0
).length;

applicants.schema_version = "1.1.0";
applicants.dataset.normalized_counts = {
  developers: list.length,
  project_records: projectRecords,
  respondent_linked_projects: projectRecords,
  personal_profile_records: list.filter(
    (d) =>
      (d.representative_projects || []).length === 0 && d.github_username
  ).length,
  unlinked_project_mentions:
    applicants.dataset.normalized_counts?.unlinked_project_mentions ?? 11,
  unresolved_submissions:
    applicants.unresolved_submissions?.length ?? 5,
  with_github_username: withGh,
  with_projects: withProjects,
  x_replies_ingested: Object.keys(xReplies.replies || {}).length,
  new_developers_from_live_replies: newFromReplies,
};
applicants.dataset.github_metrics_snapshot = {
  captured_at: snap.captured_at,
  source: snap.source,
  stats: snap.stats,
};
applicants.applicants = list.map(({ reply_ids, ...rest }) => {
  // keep reply_ids if present as optional field
  if (reply_ids?.length) rest.reply_ids = reply_ids;
  return rest;
});

// rebuild projects index from applicants
const projList = [];
for (const d of applicants.applicants) {
  for (const pr of d.representative_projects || []) {
    projList.push({
      project_name: pr.name,
      author: d.developer_id,
      developer_id: d.developer_id,
      github: pr.github_url,
      description: pr.description,
      category: pr.category || "unclassified",
      category_confidence: pr.category_confidence || "unclassified",
      source: pr.source,
      github_metrics: pr.github_metrics || null,
    });
  }
}
projectsIdx.schema_version = "1.1.0";
projectsIdx.projects = projList;
projectsIdx.dataset.normalized_counts = {
  project_records: projList.length,
  unverified_project_records: 0,
  unlinked_project_mentions:
    projectsIdx.unlinked_project_mentions?.length || 0,
};
projectsIdx.dataset.github_metrics_snapshot =
  applicants.dataset.github_metrics_snapshot;

writeFileSync(
  "data/applicants.json",
  JSON.stringify(applicants, null, 2) + "\n"
);
writeFileSync(
  "data/projects.json",
  JSON.stringify(projectsIdx, null, 2) + "\n"
);
writeFileSync(
  "raw-data/repos-need-fetch.json",
  JSON.stringify([...needFetch].sort(), null, 2)
);

// --- Regenerate developer markdown pages ---
mkdirSync("developers", { recursive: true });
function slugFor(d) {
  // prefer existing non-x- style if github mapped personal profile pages exist
  if (d.github_username && existsSync(`developers/${d.github_username}.md`))
    return d.github_username;
  return `x-${d.x_username}`;
}

const indexRows = [];
for (const d of applicants.applicants) {
  const slug = `x-${d.x_username}`;
  // Keep legacy filename if github-named file already exists for this user
  let filename = `${slug}.md`;
  const legacy = d.github_username
    ? `developers/${d.github_username}.md`
    : null;
  // Prefer stable x- prefix for new, keep old github-named for profile-only historical
  if (legacy && existsSync(legacy) && !existsSync(`developers/${filename}`)) {
    filename = `${d.github_username}.md`;
  }

  const display = d.name || `@${d.x_username}`;
  const gh =
    d.github_username
      ? `[${d.github_username}](https://github.com/${d.github_username})`
      : "Not confirmed in source";
  const projects = d.representative_projects || [];
  const projTable =
    projects.length === 0
      ? "_No representative repository linked in archive._\n"
      : [
          "| Project | Stars | Created | Last push | Language | Description |",
          "|---|---:|---|---|---|---|",
          ...projects.map((p) => {
            const m = p.github_metrics;
            const stars =
              m?.status === "ok" ? String(m.stargazers_count) : "—";
            const created =
              m?.status === "ok" ? m.created_at?.slice(0, 10) : "—";
            const pushed =
              m?.status === "ok" ? m.pushed_at?.slice(0, 10) : "—";
            const lang = m?.status === "ok" ? m.language || "—" : "—";
            const desc = (p.description || m?.description || "")
              .replace(/\|/g, "\\|")
              .replace(/\n/g, " ")
              .slice(0, 160);
            return `| [${p.name}](${p.github_url}) | ${stars} | ${created} | ${pushed} | ${lang} | ${desc} |`;
          }),
        ].join("\n") + "\n";

  const notes = (d.notes || []).map((n) => `- ${n}`).join("\n") || "- —";
  const body = `# ${display}

## Profile

- X: @${d.x_username}
- GitHub: ${gh}
- Developer ID: \`${d.developer_id}\`

## Background

${d.background || d.bio || "Not stated in source."}

## Representative Projects

${projTable}
## Notes

${notes}
- Source capture: ${d.source?.captured_at || "n/a"}
`;

  writeFileSync(join("developers", filename), body);
  indexRows.push({
    file: filename,
    display,
    x: d.x_username,
    gh: d.github_username || "—",
    n: projects.length,
  });
}

const indexMd = `# Developers

This directory contains ${list.length} developer-centric profiles.

The canonical machine-readable records are in [data/applicants.json](../data/applicants.json).

GitHub metrics (\`stargazers_count\`, \`created_at\`, \`pushed_at\`, …) come from a point-in-time GitHub API snapshot and will drift.

| Developer | X | GitHub | Projects |
|---|---|---|---:|
${indexRows
  .map(
    (r) =>
      `| [${r.display}](${r.file}) | @${r.x} | ${
        r.gh === "—"
          ? "—"
          : `[${r.gh}](https://github.com/${r.gh})`
      } | ${r.n} |`
  )
  .join("\n")}
`;

writeFileSync("developers/README.md", indexMd);

console.log(
  JSON.stringify(
    {
      developers: list.length,
      projects: projectRecords,
      with_github_username: withGh,
      new_from_replies: newFromReplies,
      repos_need_fetch: needFetch.size,
      x_replies: Object.keys(xReplies.replies || {}).length,
    },
    null,
    2
  )
);
