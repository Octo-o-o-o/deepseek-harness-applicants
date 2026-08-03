#!/usr/bin/env node
/**
 * Standard archive builder (Layer 0 → Layer 1 → Layer 2).
 *
 * Inputs:
 *   raw-data/x/replies.json
 *   raw-data/github/repos-snapshot.json  (optional; metrics attached if present)
 *   deepseek-harness-*.md (frozen reports; appendix-derived baseline via existing applicants or appendix parses)
 *   data/applicants.json (previous canonical — preserved fields for known ids)
 *
 * Outputs:
 *   data/applicants.json
 *   data/projects.json
 *   developers/*.md + developers/README.md
 *   raw-data/x/crawl-state.json (counts only)
 */
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
} from "fs";
import { join } from "path";

const SNAPSHOT_ID = "2026-08-03-manual";
const SOURCE_POST = "https://x.com/tianyi/status/2083519855203078320";

function loadJson(path, fallback = null) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}

const prevApplicants = loadJson("data/applicants.json", { applicants: [], unresolved_submissions: [] });
const xStore = loadJson("raw-data/x/replies.json", { replies: {} });
const snap = loadJson("raw-data/github/repos-snapshot.json", {
  repos: {},
  captured_at: null,
  stats: {},
});

function parseRepo(url) {
  if (!url) return null;
  const m = String(url).match(
    /github\.com\/([A-Za-z0-9_.-]+)(?:\/([A-Za-z0-9_.-]+))?/i
  );
  if (!m) return null;
  const owner = m[1];
  // NOTE: the second path segment is always a repository name, never a UI tab
  // (tabs such as /pulse, /actions or /security only exist *under* a repo).
  // Repos named "pulse", "actions" etc. must not be treated as profile URLs.
  const repo = m[2] ? m[2].replace(/\.git$/i, "") : null;
  return { owner, repo, profile_only: !repo };
}

function metricsFor(owner, repo) {
  if (!owner || !repo) return null;
  const key = `${owner}/${repo}`.toLowerCase();
  const r = snap.repos?.[key];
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
      archived: !!r.archived,
      owner_login: r.owner_login,
      topics: r.topics || [],
      license: r.license ?? null,
      homepage: r.homepage ?? null,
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
    /GitHub\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})(?![\s]*[:/])/gi,
    /github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})(?:\s|$|[),.])/gi,
  ];
  // dedicated id patterns first
  for (const re of [
    /GitHub\s*I[Dd]\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /Github\s*id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /Github\s*Id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /GitHub\s*：\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /ID\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
    /我的id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/gi,
  ]) {
    let m;
    while ((m = re.exec(text))) {
      const id = m[1];
      if (!["http", "https", "www", "github"].includes(id.toLowerCase()))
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
      ["commits", "issues", "pulls", "tree", "blob", "actions"].includes(
        repo.toLowerCase()
      )
    )
      repo = null;
    if (repo)
      repos.push({
        owner,
        repo,
        url: `https://github.com/${owner}/${repo}`,
      });
    else profiles.push({ owner, url: `https://github.com/${owner}` });
  }
  return {
    github_username: github_ids[0] || null,
    github_ids: [...new Set(github_ids)],
    repos,
    profiles,
  };
}

/** Heuristic: does this reply look like an application? */
function isApplicantReply(text, extracted) {
  if (!text) return false;
  if (extracted.repos.length > 0) return true;
  if (extracted.github_username) return true;
  if (extracted.profiles.length > 0) return true;
  const t = text.toLowerCase();
  if (/报名|内测|申请|申请参加|sign me|join the|beta|github\s*id/i.test(text))
    return true;
  if (/github\.com\//i.test(text)) return true;
  return false;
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
      background: extra.background || null,
      representative_projects: [],
      notes: [],
      submissions: [],
      source: {
        origin: "DeepSeek Harness Early Access X post",
        x_post_url: SOURCE_POST,
        snapshot_id: SNAPSHOT_ID,
        captured_at: new Date().toISOString().slice(0, 10),
        identity_status: extra.github_username ? "github_mapped" : "x_only",
      },
    });
  }
  const d = map.get(key);
  if (extra.github_username && !d.github_username) {
    d.github_username = extra.github_username;
    d.github_profile_url = `https://github.com/${extra.github_username}`;
    d.source.identity_status = "github_mapped";
  }
  if (extra.name && !d.name) d.name = extra.name;
  if (extra.bio && !d.bio) d.bio = extra.bio;
  if (extra.background && !d.background) d.background = extra.background;
  return d;
}

function addProject(dev, { name, github_url, description, category, source, category_confidence }) {
  const url = github_url;
  const exists = (dev.representative_projects || []).some(
    (p) =>
      (p.github_url || "").toLowerCase() === url.toLowerCase() ||
      p.name === name
  );
  if (exists) {
    // merge metrics/description if missing
    const p = dev.representative_projects.find(
      (x) =>
        (x.github_url || "").toLowerCase() === url.toLowerCase() ||
        x.name === name
    );
    if (p && !p.description && description) p.description = description;
    if (p && !p.github_metrics) {
      const parsed = parseRepo(url);
      if (parsed?.repo) p.github_metrics = metricsFor(parsed.owner, parsed.repo);
    }
    return;
  }
  const parsed = parseRepo(url);
  const metrics =
    parsed && parsed.repo ? metricsFor(parsed.owner, parsed.repo) : null;
  dev.representative_projects.push({
    name: name || (parsed?.repo ? `${parsed.owner}/${parsed.repo}` : url),
    github_url: url,
    description:
      description ||
      (metrics?.status === "ok" ? metrics.description : null) ||
      null,
    category: category || "unclassified",
    category_confidence: category_confidence || "unclassified",
    source: source || {
      document: "raw-data/x/replies.json",
      section: "live replies",
    },
    ...(metrics ? { github_metrics: metrics } : {}),
  });
}

// ---------- seed from previous canonical (preserves categories & notes) ----------
const map = new Map();
for (const d of prevApplicants.applicants || []) {
  const copy = JSON.parse(JSON.stringify(d));
  copy.submissions = copy.submissions || [];
  copy.notes = copy.notes || [];
  map.set(d.x_username.toLowerCase(), copy);
}

// ---------- merge live replies ----------
let applicantReplies = 0;
let nonApplicantReplies = 0;
for (const [id, r] of Object.entries(xStore.replies || {})) {
  if (!r.username) continue;
  // skip bot noise optionally but still keep raw
  // Prefer expanded text; also fold any explicit urls[] from API export
  let text = r.text || "";
  if (Array.isArray(r.urls) && r.urls.length) {
    for (const u of r.urls) {
      if (u && !text.includes(u)) text = `${text}\n${u}`;
    }
  }
  const extracted = extractFromText(text);
  const isApp = isApplicantReply(text, extracted);
  if (!isApp) {
    nonApplicantReplies++;
    continue;
  }
  applicantReplies++;
  const dev = ensureDev(map, r.username, {
    github_username: extracted.github_username,
    name: r.name || null,
  });
  if (!dev.submissions.some((s) => s.reply_id === id)) {
    dev.submissions.push({
      reply_id: id,
      reply_url: `https://x.com/${r.username}/status/${id}`,
      created_at: r.created_at || null,
      text: text || null,
    });
  }
  if (extracted.github_username && !dev.github_username) {
    dev.github_username = extracted.github_username;
    dev.github_profile_url = `https://github.com/${extracted.github_username}`;
    dev.source.identity_status = "github_mapped";
  }
  // profile-only github.com/user
  if (!dev.github_username && extracted.profiles.length === 1 && extracted.repos.length === 0) {
    dev.github_username = extracted.profiles[0].owner;
    dev.github_profile_url = extracted.profiles[0].url;
    dev.source.identity_status = "github_mapped";
  }
  for (const repo of extracted.repos) {
    addProject(dev, {
      name: `${repo.owner}/${repo.repo}`,
      github_url: repo.url,
      description: null,
      category: "unclassified",
      category_confidence: "unclassified",
      source: {
        document: "raw-data/x/replies.json",
        section: "live replies",
        reply_id: id,
      },
    });
  }
}

// re-attach metrics for all
const needFetch = new Set();
for (const dev of map.values()) {
  for (const pr of dev.representative_projects || []) {
    const parsed = parseRepo(pr.github_url);
    if (!parsed?.repo) continue;
    const m = metricsFor(parsed.owner, parsed.repo);
    if (m) {
      pr.github_metrics = m;
      if (!pr.description && m.status === "ok" && m.description)
        pr.description = m.description;
    } else {
      needFetch.add(`${parsed.owner}/${parsed.repo}`);
    }
  }
}

const list = [...map.values()].sort((a, b) =>
  a.x_username.localeCompare(b.x_username, "en", { sensitivity: "base" })
);

const projectRecords = list.reduce(
  (s, d) => s + (d.representative_projects?.length || 0),
  0
);
const withGh = list.filter((d) => d.github_username).length;
const withProjects = list.filter(
  (d) => (d.representative_projects || []).length > 0
).length;

const applicantsOut = {
  schema_version: "1.2.0",
  dataset: {
    id: "deepseek-harness-early-access-applicants",
    title: "DeepSeek Harness Early Access Applicants Archive",
    description:
      "Developer-centric archive of DeepSeek Harness early-access applicants. Layer-1 canonical records built from frozen reports + X reply dump + GitHub metrics snapshot.",
    snapshot_id: SNAPSHOT_ID,
    captured_at: new Date().toISOString().slice(0, 10),
    source_origin: "DeepSeek Harness Early Access X post",
    source_url: SOURCE_POST,
    source_documents: [
      "deepseek-harness-内测回复开发者调研报告_utf8.md",
      "deepseek-harness-团建现场深度解说.md",
      "raw-data/x/replies.json",
      "raw-data/github/repos-snapshot.json",
    ],
    reported_source_counts: prevApplicants.dataset?.reported_source_counts || {
      reply_posts: 380,
      distinct_users: 368,
      users_with_github_work: 292,
      verified_repositories_or_profiles: 284,
      reported_404_repositories: 5,
    },
    normalized_counts: {
      developers: list.length,
      project_records: projectRecords,
      with_github_username: withGh,
      with_projects: withProjects,
      profile_only: list.filter(
        (d) =>
          (d.representative_projects || []).length === 0 && d.github_username
      ).length,
      x_replies_raw: Object.keys(xStore.replies || {}).length,
      x_replies_classified_applicant: applicantReplies,
      x_replies_classified_non_applicant: nonApplicantReplies,
      unlinked_project_mentions:
        prevApplicants.dataset?.normalized_counts?.unlinked_project_mentions ??
        11,
      unresolved_submissions:
        prevApplicants.unresolved_submissions?.length ?? 5,
    },
    count_note:
      "normalized_counts are computed from Layer-1 records only. Live X reply counters include nested/spam and are not equal to developer count.",
    github_metrics_snapshot: {
      captured_at: snap.captured_at,
      source: snap.source || "GitHub REST API via gh cli",
      stats: snap.stats || {},
    },
  },
  applicants: list.map((d) => {
    // keep submissions but trim huge text duplication in notes
    return d;
  }),
  unresolved_submissions: (prevApplicants.unresolved_submissions || []).map(
    (u) => {
      const parsed = parseRepo(u.github_url);
      const m =
        parsed?.repo ? metricsFor(parsed.owner, parsed.repo) : u.github_metrics;
      return m ? { ...u, github_metrics: m } : u;
    }
  ),
};

const prevProjects = loadJson("data/projects.json", {
  unlinked_project_mentions: [],
});
const projList = [];
for (const d of applicantsOut.applicants) {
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

const projectsOut = {
  schema_version: "1.2.0",
  dataset: {
    id: "deepseek-harness-project-index",
    description:
      "Auxiliary project index. Developer records in applicants.json are canonical.",
    snapshot_id: SNAPSHOT_ID,
    captured_at: applicantsOut.dataset.captured_at,
    source_origin: "DeepSeek Harness Early Access X post",
    source_url: SOURCE_POST,
    github_metrics_snapshot: applicantsOut.dataset.github_metrics_snapshot,
    normalized_counts: {
      project_records: projList.length,
      unlinked_project_mentions:
        prevProjects.unlinked_project_mentions?.length || 0,
    },
  },
  projects: projList,
  unlinked_project_mentions: (prevProjects.unlinked_project_mentions || []).map(
    (u) => {
      const parsed = parseRepo(u.github_url);
      const m = parsed?.repo ? metricsFor(parsed.owner, parsed.repo) : null;
      return m ? { ...u, github_metrics: m } : u;
    }
  ),
};

writeFileSync("data/applicants.json", JSON.stringify(applicantsOut, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(projectsOut, null, 2) + "\n");
writeFileSync(
  "raw-data/repos-need-fetch.json",
  JSON.stringify([...needFetch].sort(), null, 2) + "\n"
);

// also write flat repo list for enricher
const allRepos = new Set();
for (const d of list) {
  for (const pr of d.representative_projects || []) {
    const p = parseRepo(pr.github_url);
    if (p?.repo) allRepos.add(`${p.owner}/${p.repo}`);
  }
  for (const u of applicantsOut.unresolved_submissions || []) {
    const p = parseRepo(u.github_url);
    if (p?.repo) allRepos.add(`${p.owner}/${p.repo}`);
  }
  for (const u of projectsOut.unlinked_project_mentions || []) {
    const p = parseRepo(u.github_url);
    if (p?.repo) allRepos.add(`${p.owner}/${p.repo}`);
  }
}
writeFileSync(
  "raw-data/repo-list.json",
  JSON.stringify([...allRepos].sort(), null, 2) + "\n"
);

// ---------- regenerate developer pages ----------
mkdirSync("developers", { recursive: true });
// remove only x-*.md generated pages that are orphaned? keep simple: rewrite all x-* and known
const indexRows = [];
for (const d of list) {
  const filename = `x-${d.x_username}.md`;
  // also keep legacy github-named files if present for same user
  const display = d.name || `@${d.x_username}`;
  const gh = d.github_username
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
              m?.status === "ok" ? (m.created_at || "").slice(0, 10) : "—";
            const pushed =
              m?.status === "ok" ? (m.pushed_at || "").slice(0, 10) : "—";
            const lang = m?.status === "ok" ? m.language || "—" : "—";
            const desc = (p.description || m?.description || "")
              .replace(/\|/g, "\\|")
              .replace(/\n/g, " ")
              .slice(0, 160);
            return `| [${p.name}](${p.github_url}) | ${stars} | ${created} | ${pushed} | ${lang} | ${desc} |`;
          }),
        ].join("\n") + "\n";

  const notes =
    (d.notes || []).map((n) => `- ${n}`).join("\n") ||
    "- Identity and projects are source-attributed; not an endorsement.";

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
- Snapshot: \`${SNAPSHOT_ID}\`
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

writeFileSync(
  "developers/README.md",
  `# Developers

${list.length} developer profiles (snapshot \`${SNAPSHOT_ID}\`).

Canonical data: [data/applicants.json](../data/applicants.json).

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
`
);

// crawl state update
const crawlState = loadJson("raw-data/x/crawl-state.json", {});
crawlState.last_build_at = new Date().toISOString();
crawlState.known_reply_ids = Object.keys(xStore.replies || {}).length;
crawlState.normalized = applicantsOut.dataset.normalized_counts;
writeFileSync("raw-data/x/crawl-state.json", JSON.stringify(crawlState, null, 2));

console.log(
  JSON.stringify(
    {
      snapshot_id: SNAPSHOT_ID,
      developers: list.length,
      projects: projectRecords,
      with_github_username: withGh,
      x_replies_raw: Object.keys(xStore.replies || {}).length,
      repos_need_fetch: needFetch.size,
      repos_total: allRepos.size,
    },
    null,
    2
  )
);
