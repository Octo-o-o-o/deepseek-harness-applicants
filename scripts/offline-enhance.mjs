#!/usr/bin/env node
/**
 * Offline enhance pack (no X API):
 * 1) Merge deep GitHub snapshot fields into applicants/projects
 * 2) Intent / identity / role confidence
 * 3) Appendix reconciliation + anomaly exports
 * 4) Category index pages + developer pages with reply excerpt
 * 5) Feed offline-finalize-style analysis lightly
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "fs";
import { join } from "path";
import {
  label,
  INTENT_LABELS,
  IDENTITY_LABELS,
  IDENTITY_BASIS_LABELS,
  ROLE_LABELS,
  RELEVANCE_LABELS,
  CONFIDENCE_LABELS,
} from "./lib/labels.mjs";

const SNAPSHOT = "2026-08-03-manual";
const BOTS = new Set(["grok"]);

const a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const pFile = JSON.parse(readFileSync("data/projects.json", "utf8"));
const snap = JSON.parse(
  readFileSync("raw-data/github/repos-snapshot.json", "utf8")
);
const appendixA = existsSync("raw-data/appendix-a-parsed.json")
  ? JSON.parse(readFileSync("raw-data/appendix-a-parsed.json", "utf8"))
  : { rows: [] };

mkdirSync("docs/analysis", { recursive: true });
mkdirSync("docs/analysis/by-category", { recursive: true });
mkdirSync("exports", { recursive: true });
mkdirSync("developers", { recursive: true });
mkdirSync("docs/schema", { recursive: true });

function parseRepo(url) {
  if (!url) return null;
  const m = String(url).match(
    /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i
  );
  if (!m) return null;
  return {
    owner: m[1],
    repo: m[2].replace(/\.git$/i, ""),
    key: `${m[1]}/${m[2].replace(/\.git$/i, "")}`.toLowerCase(),
  };
}

function metricsFromSnap(url) {
  const parsed = parseRepo(url);
  if (!parsed) return null;
  const r = snap.repos[parsed.key];
  if (!r) return null;
  if (r.status !== "ok") {
    return {
      status: r.status,
      captured_at: r.deep_enriched_at || r.fetched_at || snap.captured_at,
      full_name: r.full_name || parsed.key,
      error: r.error || null,
    };
  }
  return {
    status: "ok",
    captured_at: r.deep_enriched_at || r.fetched_at || snap.captured_at,
    full_name: r.full_name,
    html_url: r.html_url,
    description: r.description,
    stargazers_count: r.stargazers_count,
    forks_count: r.forks_count,
    watchers_count: r.watchers_count ?? null,
    open_issues_count: r.open_issues_count ?? null,
    created_at: r.created_at,
    pushed_at: r.pushed_at,
    updated_at: r.updated_at,
    language: r.language,
    languages_top: r.languages_top || null,
    languages_total_bytes: r.languages_total_bytes ?? null,
    archived: !!r.archived,
    disabled: !!r.disabled,
    default_branch: r.default_branch || null,
    owner_login: r.owner_login,
    owner_type: r.owner_type || null,
    size_kb: r.size ?? null,
    fork: !!r.fork,
    is_template: !!r.is_template,
    parent: r.parent || null,
    homepage: r.homepage,
    topics: r.topics || [],
    license: r.license ?? null,
    has_discussions: r.has_discussions ?? null,
    visibility: r.visibility || null,
    latest_release: r.latest_release || null,
    readme_excerpt: r.readme?.excerpt || null,
    readme_name: r.readme?.name || null,
  };
}

function extractGithubUsername(text) {
  if (!text) return null;
  const patterns = [
    /GitHub\s*I[Dd]\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /Github\s*id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /github\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})(?!\s*[:/])/i,
    /https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/?(?:\s|$|[),.，。])/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const id = m[1];
    if (["http", "https", "www", "github"].includes(id.toLowerCase())) continue;
    return id;
  }
  return null;
}

function classifyIntent(d) {
  if (BOTS.has((d.x_username || "").toLowerCase())) {
    return { intent: "bot", intent_confidence: "high" };
  }
  const texts = (d.submissions || []).map((s) => s.text || "").join("\n");
  const hasRepo = (d.representative_projects || []).length > 0;
  const hasGh = !!d.github_username;
  const hasUrl = /github\.com\//i.test(texts);
  const signup =
    /报名|内测|申请|申请参加|sign me|join the|beta|希望参加|想参加/i.test(
      texts
    );
  if (hasRepo && (hasGh || hasUrl || signup)) {
    return { intent: "strong_application", intent_confidence: "high" };
  }
  if (hasRepo) return { intent: "application", intent_confidence: "medium" };
  if (hasGh && !hasRepo)
    return { intent: "profile_only", intent_confidence: "medium" };
  if (signup) return { intent: "interest_only", intent_confidence: "medium" };
  if (texts.trim()) return { intent: "noise_or_comment", intent_confidence: "low" };
  return { intent: "unknown", intent_confidence: "low" };
}

function classifyIdentity(d) {
  if (BOTS.has((d.x_username || "").toLowerCase())) {
    return { identity_confidence: "bot", identity_basis: "bot_account" };
  }
  if (!d.github_username) {
    return { identity_confidence: "unconfirmed", identity_basis: "x_only" };
  }
  const texts = (d.submissions || []).map((s) => s.text || "").join("\n");
  if (
    /GitHub\s*I[Dd]\s*[:：]/i.test(texts) ||
    /Github\s*id\s*[:：]/i.test(texts)
  ) {
    return {
      identity_confidence: "explicit",
      identity_basis: "github_id_in_reply",
    };
  }
  if (
    new RegExp(`github\\.com/${d.github_username}\\b`, "i").test(texts)
  ) {
    return {
      identity_confidence: "explicit",
      identity_basis: "github_profile_url_in_reply",
    };
  }
  if (d.source?.identity_status === "github_profile") {
    return {
      identity_confidence: "explicit",
      identity_basis: "appendix_profile_table",
    };
  }
  return {
    identity_confidence: "mapped",
    identity_basis: "source_mapping",
  };
}

function classifyProjectRole(d, pr, texts) {
  const parsed = parseRepo(pr.github_url);
  const owner = (
    pr.github_metrics?.owner_login ||
    pr.repo_owner_hint ||
    parsed?.owner ||
    ""
  ).toLowerCase();
  const gh = (d.github_username || "").toLowerCase();
  const ownerType = pr.github_metrics?.owner_type || null;
  if (pr.github_metrics?.fork) {
    return { project_role: "fork", project_role_confidence: "high" };
  }
  if (gh && owner && gh === owner) {
    return { project_role: "likely_owner", project_role_confidence: "high" };
  }
  if (ownerType === "Organization") {
    if (
      gh &&
      texts &&
      new RegExp(`github\\.com/${owner}/`, "i").test(texts)
    ) {
      return {
        project_role: "org_repo_submitter",
        project_role_confidence: "medium",
      };
    }
    return {
      project_role: "org_repo",
      project_role_confidence: "medium",
    };
  }
  if (gh && owner && gh !== owner) {
    if (/贡献|contributor|maintainer|核心|维护/i.test(texts)) {
      return {
        project_role: "self_reported_contributor",
        project_role_confidence: "medium",
      };
    }
    return {
      project_role: "non_owner_link",
      project_role_confidence: "low",
    };
  }
  return { project_role: "unknown", project_role_confidence: "low" };
}

function isDeepSeekNative(pr) {
  const s = `${pr.name || ""} ${pr.description || ""} ${
    pr.github_metrics?.description || ""
  } ${(pr.github_metrics?.topics || []).join(" ")} ${
    pr.github_metrics?.readme_excerpt || ""
  }`.toLowerCase();
  return /deepseek|ds-?native|reasonix|dscode|oh-my-deepseek|g023code/.test(s);
}

function harnessRelevance(pr) {
  const s = `${pr.name || ""} ${pr.description || ""} ${
    pr.github_metrics?.description || ""
  } ${pr.github_metrics?.readme_excerpt || ""} ${(
    pr.github_metrics?.topics || []
  ).join(" ")}`.toLowerCase();
  if (
    /agent|harness|orchestr|skill|mcp|coding.?agent|llm|multi-?agent|tool.?use|sandbox/.test(
      s
    )
  )
    return "high";
  if (/ai\b|ml\b|model|gpt|claude|inference|rag\b/.test(s)) return "medium";
  const stars = pr.github_metrics?.stargazers_count || 0;
  if (stars >= 10000 && !/agent|harness|llm|mcp|skill/.test(s))
    return "low_weak_tie";
  return "unclear";
}

// ---------- enhance each developer ----------
for (const d of a.applicants) {
  const texts = (d.submissions || []).map((s) => s.text || "").join("\n");
  if (!d.github_username) {
    const id = extractGithubUsername(texts);
    if (id) {
      d.github_username = id;
      d.github_profile_url = `https://github.com/${id}`;
    }
  }
  const intent = classifyIntent(d);
  const identity = classifyIdentity(d);
  d.intent = intent.intent;
  d.intent_confidence = intent.intent_confidence;
  d.identity_confidence = identity.identity_confidence;
  d.identity_basis = identity.identity_basis;
  d.application_excerpt = ((d.submissions || [])[0]?.text || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280) || null;

  // bot clear projects already done earlier; ensure
  if (BOTS.has((d.x_username || "").toLowerCase())) {
    d.representative_projects = [];
  }

  for (const pr of d.representative_projects || []) {
    const m = metricsFromSnap(pr.github_url);
    if (m) {
      pr.github_metrics = m;
      if (!pr.description && m.description) pr.description = m.description;
      if (m.owner_login) pr.repo_owner_hint = m.owner_login;
    }
    const role = classifyProjectRole(d, pr, texts);
    pr.project_role = role.project_role;
    pr.project_role_confidence = role.project_role_confidence;
    pr.deepseek_native = isDeepSeekNative(pr);
    pr.harness_relevance = harnessRelevance(pr);
  }
}

// ---------- rebuild projects index ----------
const projList = [];
for (const d of a.applicants) {
  for (const pr of d.representative_projects || []) {
    projList.push({
      project_name: pr.name,
      author: d.developer_id,
      developer_id: d.developer_id,
      x_username: d.x_username,
      github_username: d.github_username || null,
      github: pr.github_url,
      description: pr.description || null,
      category: pr.category || "unclassified",
      category_confidence: pr.category_confidence || "unclassified",
      project_role: pr.project_role || null,
      project_role_confidence: pr.project_role_confidence || null,
      deepseek_native: !!pr.deepseek_native,
      harness_relevance: pr.harness_relevance || null,
      source: pr.source || null,
      github_metrics: pr.github_metrics || null,
      repo_owner_hint: pr.repo_owner_hint || null,
    });
  }
}

a.schema_version = "1.3.0";
a.dataset = {
  ...a.dataset,
  schema_note:
    "1.3.0 adds intent/identity confidence, project_role, deep github metrics (no clone), harness_relevance",
  enhanced_at: new Date().toISOString(),
  normalized_counts: {
    ...(a.dataset?.normalized_counts || {}),
    developers: a.applicants.length,
    project_records: projList.length,
    with_github_username: a.applicants.filter((d) => d.github_username).length,
    with_projects: a.applicants.filter(
      (d) => (d.representative_projects || []).length > 0
    ).length,
    strong_applications: a.applicants.filter(
      (d) => d.intent === "strong_application"
    ).length,
    deepseek_native_projects: projList.filter((p) => p.deepseek_native).length,
  },
};

pFile.schema_version = "1.3.0";
pFile.projects = projList;
pFile.dataset = {
  ...pFile.dataset,
  enhanced_at: a.dataset.enhanced_at,
  normalized_counts: {
    project_records: projList.length,
    unlinked_project_mentions: pFile.unlinked_project_mentions?.length || 0,
  },
};

writeFileSync("data/applicants.json", JSON.stringify(a, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(pFile, null, 2) + "\n");

// ---------- CSV helpers ----------
function csvEscape(v) {
  if (v == null) return "";
  const s = String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCsv(rows, headers) {
  return (
    [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")),
    ].join("\n") + "\n"
  );
}

// ---------- Appendix reconciliation ----------
const apiRepos = new Map(); // key -> applicants
for (const pr of projList) {
  const parsed = parseRepo(pr.github);
  if (!parsed) continue;
  if (!apiRepos.has(parsed.key)) apiRepos.set(parsed.key, []);
  apiRepos.get(parsed.key).push(pr);
}
const reportRepos = new Map();
for (const row of appendixA.rows || []) {
  const parsed = parseRepo(row.github_url);
  if (!parsed) continue;
  reportRepos.set(parsed.key, row);
}
const onlyReport = [...reportRepos.keys()].filter((k) => !apiRepos.has(k));
const onlyApi = [...apiRepos.keys()].filter((k) => !reportRepos.has(k));
const both = [...reportRepos.keys()].filter((k) => apiRepos.has(k));

const reconMd = `# 调研报告附录 vs API 档案对账

Snapshot: \`${SNAPSHOT}\`

| 集合 | 数量 |
|------|-----:|
| 附录 A 可解析仓库 | ${reportRepos.size} |
| 当前档案不重复仓库 | ${apiRepos.size} |
| 两边都有 | ${both.length} |
| 仅附录有 | ${onlyReport.length} |
| 仅档案有（API/后续补充） | ${onlyApi.length} |
| unlinked_project_mentions | ${pFile.unlinked_project_mentions?.length || 0} |
| unresolved_submissions (404 等) | ${a.unresolved_submissions?.length || 0} |

## 仅附录有（前 50）

| 仓库 | 附录 X | 附录 Stars |
|------|--------|----------:|
${onlyReport
  .slice(0, 50)
  .map((k) => {
    const r = reportRepos.get(k);
    return `| ${k} | @${r.x_username || "—"} | ${r.stars ?? "—"} |`;
  })
  .join("\n")}

## 说明

- 「仅档案有」通常来自 X API 全量回复中附录未收录的长尾报名。
- 「仅附录有」可能是 API 时间窗外、已删回复、或解析失败；不自动删除档案侧数据。
- 报告叙事中的 17 个「仅 GitHub ID」若仍无稳定映射，不会伪造进 applicants。
`;
writeFileSync("docs/analysis/appendix-reconciliation.md", reconMd);
writeFileSync(
  "exports/recon-only-appendix.csv",
  toCsv(
    onlyReport.map((k) => {
      const r = reportRepos.get(k);
      return {
        repo: k,
        x_username: r.x_username || "",
        stars_report: r.stars ?? "",
        github_url: r.github_url || "",
      };
    }),
    ["repo", "x_username", "stars_report", "github_url"]
  )
);
writeFileSync(
  "exports/recon-only-archive.csv",
  toCsv(
    onlyApi.slice(0, 5000).map((k) => {
      const list = apiRepos.get(k) || [];
      return {
        repo: k,
        applicants: list.map((x) => x.x_username).join(";"),
        stars: list[0]?.github_metrics?.stargazers_count ?? "",
      };
    }),
    ["repo", "applicants", "stars"]
  )
);

// ---------- Anomalies ----------
// shared repos
const shared = [...apiRepos.entries()]
  .filter(([, list]) => {
    const xs = new Set(list.map((x) => x.x_username));
    return xs.size >= 2;
  })
  .map(([repo, list]) => ({
    repo,
    n_applicants: new Set(list.map((x) => x.x_username)).size,
    applicants: [...new Set(list.map((x) => `@${x.x_username}`))].join(" "),
    stars: list[0]?.github_metrics?.stargazers_count ?? "",
    roles: list.map((x) => `${x.x_username}:${x.project_role || "?"}`).join("; "),
  }))
  .sort((a, b) => b.n_applicants - a.n_applicants);

// weak high star
const weakHigh = projList
  .filter(
    (p) =>
      p.harness_relevance === "low_weak_tie" ||
      ((p.github_metrics?.stargazers_count || 0) >= 5000 &&
        p.harness_relevance !== "high")
  )
  .map((p) => ({
    project: p.project_name,
    stars: p.github_metrics?.stargazers_count ?? "",
    x: p.x_username,
    relevance: p.harness_relevance,
    category: p.category,
    role: p.project_role,
  }))
  .sort((a, b) => (b.stars || 0) - (a.stars || 0));

// org repos
const orgRepos = projList
  .filter((p) => p.github_metrics?.owner_type === "Organization")
  .map((p) => ({
    project: p.project_name,
    org: p.github_metrics?.owner_login,
    x: p.x_username,
    github_username: p.github_username || "",
    role: p.project_role,
    stars: p.github_metrics?.stargazers_count ?? "",
  }));

// forks
const forks = projList
  .filter((p) => p.github_metrics?.fork)
  .map((p) => ({
    project: p.project_name,
    parent: p.github_metrics?.parent || "",
    x: p.x_username,
    stars: p.github_metrics?.stargazers_count ?? "",
  }));

writeFileSync(
  "exports/anomaly-shared-repos.csv",
  toCsv(shared, ["repo", "n_applicants", "applicants", "stars", "roles"])
);
writeFileSync(
  "exports/anomaly-weak-high-star.csv",
  toCsv(weakHigh, [
    "project",
    "stars",
    "x",
    "relevance",
    "category",
    "role",
  ])
);
writeFileSync(
  "exports/anomaly-org-repos.csv",
  toCsv(orgRepos, [
    "project",
    "org",
    "x",
    "github_username",
    "role",
    "stars",
  ])
);
writeFileSync(
  "exports/anomaly-forks.csv",
  toCsv(forks, ["project", "parent", "x", "stars"])
);

const anomalyMd = `# 异常与需谨慎解读清单

Snapshot: \`${SNAPSHOT}\`

## 同仓被多人报名（${shared.length}）

完整：\`exports/anomaly-shared-repos.csv\`

| 仓库 | 人数 | 报名者 | Stars |
|------|--:|-----------|------:|
${shared
  .slice(0, 40)
  .map(
    (r) =>
      `| ${r.repo} | ${r.n_applicants} | ${r.applicants.slice(0, 60)} | ${r.stars} |`
  )
  .join("\n")}

## 高星但 harness 关联可能偏弱（${weakHigh.length}）

完整：\`exports/anomaly-weak-high-star.csv\`

启发式：高 star 且描述/topics 缺少 agent/harness/llm 等关键词。分析影响力时建议降权或单独标注。

## 组织仓库（${orgRepos.length}）

完整：\`exports/anomaly-org-repos.csv\`  
报名者未必是 owner；看 \`project_role\`。

## Fork 仓库（${forks.length}）

完整：\`exports/anomaly-forks.csv\`
`;
writeFileSync("docs/analysis/anomalies.md", anomalyMd);

// ---------- Category indexes ----------
const byCat = {};
for (const pr of projList) {
  const c = pr.category || "unclassified";
  if (!byCat[c]) byCat[c] = [];
  byCat[c].push(pr);
}
const catIndexLines = [
  `# 按赛道索引`,
  ``,
  `Snapshot: \`${SNAPSHOT}\``,
  ``,
  `| 赛道 | 项目数 | 页面 |`,
  `|---|---:|---|`,
];
for (const [cat, list] of Object.entries(byCat).sort(
  (x, y) => y[1].length - x[1].length
)) {
  const uniq = new Map();
  for (const pr of list) {
    const k = parseRepo(pr.github)?.key || pr.github;
    if (!uniq.has(k)) uniq.set(k, pr);
  }
  const arr = [...uniq.values()].sort(
    (x, y) =>
      (y.github_metrics?.stargazers_count || 0) -
      (x.github_metrics?.stargazers_count || 0)
  );
  const fname = `${cat}.md`;
  catIndexLines.push(
    `| ${cat} | ${arr.length} | [${fname}](./${fname}) |`
  );
  let body = `# ${cat}\n\n共 **${arr.length}** 个不重复仓库。\n\n| 项目 | Stars | 语言 | 报名者 | 角色 | 相关性 | 上线时间 | 最后更新 |\n|---|---:|---|---|---|---|---|---|\n`;
  for (const pr of arr) {
    const stars =
      pr.github_metrics?.status === "ok"
        ? pr.github_metrics.stargazers_count
        : "—";
    const lang = pr.github_metrics?.language || "—";
    const created =
      pr.github_metrics?.status === "ok"
        ? (pr.github_metrics.created_at || "").slice(0, 10)
        : "—";
    const pushed =
      pr.github_metrics?.status === "ok"
        ? (pr.github_metrics.pushed_at || "").slice(0, 10)
        : "—";
    body += `| [${pr.project_name}](${pr.github}) | ${stars} | ${lang} | @${pr.x_username} | ${label(ROLE_LABELS, pr.project_role)} | ${label(RELEVANCE_LABELS, pr.harness_relevance)} | ${created} | ${pushed} |\n`;
  }
  writeFileSync(join("docs/analysis/by-category", fname), body);
}
writeFileSync(
  "docs/analysis/by-category/README.md",
  catIndexLines.join("\n") + "\n"
);

// deepseek native index
const dn = projList.filter((p) => p.deepseek_native);
const dnUniq = new Map();
for (const pr of dn) {
  const k = parseRepo(pr.github)?.key || pr.github;
  if (!dnUniq.has(k)) dnUniq.set(k, pr);
}
writeFileSync(
  "docs/analysis/deepseek-native.md",
  `# DeepSeek-native 启发式列表

共 **${dnUniq.size}** 个不重复仓库（名称/描述/topics/README 摘要命中关键词）。

| 项目 | Stars | 报名者 | 简介 |
|---|---:|---|---|
${[...dnUniq.values()]
  .sort(
    (x, y) =>
      (y.github_metrics?.stargazers_count || 0) -
      (x.github_metrics?.stargazers_count || 0)
  )
  .map((pr) => {
    const stars = pr.github_metrics?.stargazers_count ?? "—";
    const desc = (pr.description || "")
      .replace(/\|/g, "\\|")
      .replace(/\n/g, " ")
      .slice(0, 100);
    return `| [${pr.project_name}](${pr.github}) | ${stars} | @${pr.x_username} | ${desc} |`;
  })
  .join("\n")}
`
);

// ---------- Developer pages with excerpt ----------
const indexRows = [];
for (const d of a.applicants) {
  const filename = `x-${d.x_username}.md`;
  const display = d.name || `@${d.x_username}`;
  const gh = d.github_username
    ? `[${d.github_username}](https://github.com/${d.github_username})`
    : "未在来源中确认";
  const projects = d.representative_projects || [];
  const projTable =
    projects.length === 0
      ? "_来源中未关联代表仓库。_\n"
      : [
          "| 项目 | Stars | 上线 | 最后更新 | 语言 | 角色 | 简介 |",
          "|---|---:|---|---|---|---|---|",
          ...projects.map((pr) => {
            const m = pr.github_metrics;
            const stars =
              m?.status === "ok" ? String(m.stargazers_count) : "—";
            const created =
              m?.status === "ok" ? (m.created_at || "").slice(0, 10) : "—";
            const pushed =
              m?.status === "ok" ? (m.pushed_at || "").slice(0, 10) : "—";
            const lang = m?.status === "ok" ? m.language || "—" : "—";
            const role = label(ROLE_LABELS, pr.project_role);
            const desc = (pr.description || "")
              .replace(/\|/g, "\\|")
              .replace(/\n/g, " ")
              .slice(0, 100);
            return `| [${pr.name}](${pr.github_url}) | ${stars} | ${created} | ${pushed} | ${lang} | ${role} | ${desc} |`;
          }),
        ].join("\n") + "\n";

  const excerpt = d.application_excerpt
    ? `> ${d.application_excerpt.replace(/\n/g, " ")}\n`
    : "_No reply text stored._\n";

  writeFileSync(
    join("developers", filename),
    `# ${display}

## 档案

- X: @${d.x_username}
- GitHub: ${gh}
- 开发者 ID: \`${d.developer_id}\`
- 意图: ${label(INTENT_LABELS, d.intent)}（置信度 ${label(CONFIDENCE_LABELS, d.intent_confidence)}）
- 身份: ${label(IDENTITY_LABELS, d.identity_confidence)}（${label(IDENTITY_BASIS_LABELS, d.identity_basis)}）

## 申请摘录

${excerpt}
## 代表项目

${projTable}
## 备注

${(d.notes || []).map((n) => `- ${n}`).join("\n") || "- —"}
- 快照: \`${SNAPSHOT}\`
`
  );
  indexRows.push({
    file: filename,
    display,
    x: d.x_username,
    gh: d.github_username || "—",
    n: projects.length,
    intent: d.intent,
  });
}

writeFileSync(
  "developers/README.md",
  `# 开发者档案

共 **${a.applicants.length}** 位开发者 · 快照 \`${SNAPSHOT}\` · schema 1.3.0

权威数据: [data/applicants.json](../data/applicants.json)

| 开发者 | X | GitHub | 意图 | 项目数 |
|---|---|---|---|---:|
${indexRows
  .map(
    (r) =>
      `| [${r.display}](${r.file}) | @${r.x} | ${
        r.gh === "—" ? "—" : `[${r.gh}](https://github.com/${r.gh})`
      } | ${label(INTENT_LABELS, r.intent)} | ${r.n} |`
  )
  .join("\n")}
`
);

// enhanced applicants/projects csv
writeFileSync(
  "exports/applicants.csv",
  toCsv(
    a.applicants.map((d) => ({
      developer_id: d.developer_id,
      x_username: d.x_username,
      github_username: d.github_username || "",
      name: d.name || "",
      intent: d.intent || "",
      intent_confidence: d.intent_confidence || "",
      identity_confidence: d.identity_confidence || "",
      identity_basis: d.identity_basis || "",
      project_count: (d.representative_projects || []).length,
      application_excerpt: (d.application_excerpt || "").slice(0, 200),
    })),
    [
      "developer_id",
      "x_username",
      "github_username",
      "name",
      "intent",
      "intent_confidence",
      "identity_confidence",
      "identity_basis",
      "project_count",
      "application_excerpt",
    ]
  )
);

writeFileSync(
  "exports/projects.csv",
  toCsv(
    projList.map((pr) => ({
      project_name: pr.project_name,
      github: pr.github,
      x_username: pr.x_username,
      github_username: pr.github_username || "",
      category: pr.category,
      project_role: pr.project_role || "",
      harness_relevance: pr.harness_relevance || "",
      deepseek_native: pr.deepseek_native ? "yes" : "no",
      stars: pr.github_metrics?.stargazers_count ?? "",
      forks: pr.github_metrics?.forks_count ?? "",
      language: pr.github_metrics?.language || "",
      owner_type: pr.github_metrics?.owner_type || "",
      fork: pr.github_metrics?.fork ? "yes" : "no",
      created_at: (pr.github_metrics?.created_at || "").slice(0, 10),
      pushed_at: (pr.github_metrics?.pushed_at || "").slice(0, 10),
      latest_release: pr.github_metrics?.latest_release?.tag_name || "",
      description: (pr.description || "").replace(/\s+/g, " ").slice(0, 300),
    })),
    [
      "project_name",
      "github",
      "x_username",
      "github_username",
      "category",
      "project_role",
      "harness_relevance",
      "deepseek_native",
      "stars",
      "forks",
      "language",
      "owner_type",
      "fork",
      "created_at",
      "pushed_at",
      "latest_release",
      "description",
    ]
  )
);

// analysis README update
writeFileSync(
  "docs/analysis/README.md",
  `# 分析结果

Snapshot: \`${SNAPSHOT}\` · schema 1.3.0 · enhanced ${a.dataset.enhanced_at}

| 文档 | 说明 |
|------|------|
| [ecosystem-report.md](./ecosystem-report.md) | 生态总报告（若存在） |
| [leaderboards.md](./leaderboards.md) | Stars 榜单 |
| [appendix-reconciliation.md](./appendix-reconciliation.md) | 附录 vs 档案对账 |
| [anomalies.md](./anomalies.md) | 同仓多人 / 弱相关高星 / 组织仓 / fork |
| [deepseek-native.md](./deepseek-native.md) | DeepSeek-native 启发式 |
| [by-category/](./by-category/) | 分赛道索引 |
| [review-queues.md](./review-queues.md) | 待确认身份/无项目 |

CSV：[\`exports/\`](../../exports/)
`
);

console.log(
  JSON.stringify(
    {
      schema: a.schema_version,
      developers: a.applicants.length,
      projects: projList.length,
      intent: a.applicants.reduce((acc, d) => {
        acc[d.intent] = (acc[d.intent] || 0) + 1;
        return acc;
      }, {}),
      identity: a.applicants.reduce((acc, d) => {
        acc[d.identity_confidence] = (acc[d.identity_confidence] || 0) + 1;
        return acc;
      }, {}),
      shared_repos: shared.length,
      org_repos: orgRepos.length,
      forks: forks.length,
      weak_high: weakHigh.length,
      only_appendix: onlyReport.length,
      only_archive: onlyApi.length,
      deep_metrics_ok: projList.filter(
        (p) => p.github_metrics?.status === "ok" && p.github_metrics?.languages_top
      ).length,
      with_readme: projList.filter((p) => p.github_metrics?.readme_excerpt)
        .length,
    },
    null,
    2
  )
);
