#!/usr/bin/env node
/**
 * Offline finalize (no X API, no network except already-cached data):
 * - Dedupe projects per developer by github_url
 * - Rebuild projects index consistently
 * - Emit analysis reports, leaderboards, review queues, CSV exports
 * - Regenerate developers README summary stats
 *
 * Usage: node scripts/offline-finalize.mjs
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "fs";
import { join } from "path";

const SNAPSHOT = "2026-08-03-manual";
const a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const prevProjects = JSON.parse(readFileSync("data/projects.json", "utf8"));

mkdirSync("docs/analysis", { recursive: true });
mkdirSync("exports", { recursive: true });

const fix = {
  deduped_project_rows: 0,
  developers_touched: 0,
};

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

function isDeepSeekNative(pr) {
  const s = `${pr.name || ""} ${pr.description || ""} ${
    pr.github_metrics?.description || ""
  } ${(pr.github_metrics?.topics || []).join(" ")}`.toLowerCase();
  return /deepseek|ds-?native|reasonix|dscode|oh-my-deepseek|g023code|orca-agent/.test(
    s
  );
}

// ---------- 1. Dedupe projects per developer ----------
for (const d of a.applicants) {
  const list = d.representative_projects || [];
  if (list.length <= 1) continue;
  const seen = new Map();
  const out = [];
  let removed = 0;
  for (const pr of list) {
    const parsed = parseRepo(pr.github_url);
    const key = parsed?.key || (pr.github_url || pr.name || "").toLowerCase();
    if (seen.has(key)) {
      // merge richer fields into first
      const first = seen.get(key);
      if (!first.description && pr.description) first.description = pr.description;
      if (!first.github_metrics && pr.github_metrics)
        first.github_metrics = pr.github_metrics;
      if (
        (!first.category || first.category === "unclassified") &&
        pr.category &&
        pr.category !== "unclassified"
      ) {
        first.category = pr.category;
        first.category_confidence = pr.category_confidence;
      }
      removed++;
      continue;
    }
    seen.set(key, pr);
    out.push(pr);
  }
  if (removed) {
    d.representative_projects = out;
    fix.deduped_project_rows += removed;
    fix.developers_touched++;
  }
}

// ---------- 2. Rebuild project index ----------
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
      harness_relevance: pr.harness_relevance || null,
      source: pr.source || null,
      github_metrics: pr.github_metrics || null,
      repo_owner_hint: pr.repo_owner_hint || pr.github_metrics?.owner_login || null,
      deepseek_native: pr.deepseek_native ?? isDeepSeekNative(pr),
    });
  }
}

// unique by url for leaderboards (keep max stars row / first applicant)
const BOT_X = new Set(["grok"]);
const byUrl = new Map();
function prefer(a, b) {
  const ab = BOT_X.has((a.x_username || "").toLowerCase()) ? 1 : 0;
  const bb = BOT_X.has((b.x_username || "").toLowerCase()) ? 1 : 0;
  if (ab !== bb) return ab < bb ? a : b; // non-bot first
  const ps = a.github_metrics?.stargazers_count ?? -1;
  const cs = b.github_metrics?.stargazers_count ?? -1;
  return cs > ps ? b : a;
}
for (const pr of projList) {
  const parsed = parseRepo(pr.github);
  const key = parsed?.key || pr.github;
  if (!byUrl.has(key)) byUrl.set(key, pr);
  else byUrl.set(key, prefer(byUrl.get(key), pr));
}
const uniqueProjects = [...byUrl.values()];

// ---------- 3. Stats ----------
const withGh = a.applicants.filter((d) => d.github_username).length;
const withProjects = a.applicants.filter(
  (d) => (d.representative_projects || []).length > 0
).length;
const catHist = {};
const langHist = {};
let starsSum = 0;
let starsN = 0;
for (const pr of uniqueProjects) {
  catHist[pr.category] = (catHist[pr.category] || 0) + 1;
  if (pr.github_metrics?.status === "ok") {
    const lang = pr.github_metrics.language || "(none)";
    langHist[lang] = (langHist[lang] || 0) + 1;
    starsSum += pr.github_metrics.stargazers_count || 0;
    starsN++;
  }
}
const deepseekNative = uniqueProjects.filter((p) => p.deepseek_native);

a.dataset.normalized_counts = {
  ...(a.dataset.normalized_counts || {}),
  developers: a.applicants.length,
  project_records: projList.length,
  unique_project_urls: uniqueProjects.length,
  with_github_username: withGh,
  with_projects: withProjects,
  deepseek_native_projects: deepseekNative.length,
  finalize_fix: fix,
};
a.dataset.finalized_at = new Date().toISOString();

const projectsOut = {
  schema_version: a.schema_version || "1.2.0",
  dataset: {
    ...(prevProjects.dataset || {}),
    snapshot_id: SNAPSHOT,
    finalized_at: a.dataset.finalized_at,
    normalized_counts: {
      project_records: projList.length,
      unique_project_urls: uniqueProjects.length,
      unlinked_project_mentions:
        prevProjects.unlinked_project_mentions?.length || 0,
    },
  },
  projects: projList,
  unlinked_project_mentions: prevProjects.unlinked_project_mentions || [],
};

writeFileSync("data/applicants.json", JSON.stringify(a, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(projectsOut, null, 2) + "\n");

// ---------- 4. CSV helpers ----------
function csvEscape(v) {
  if (v == null) return "";
  const s = String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCsv(rows, headers) {
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(headers.map((h) => csvEscape(r[h])).join(","));
  }
  return lines.join("\n") + "\n";
}

// applicants csv
const appRows = a.applicants.map((d) => ({
  developer_id: d.developer_id,
  x_username: d.x_username,
  github_username: d.github_username || "",
  name: d.name || "",
  project_count: (d.representative_projects || []).length,
  reply_count: (d.submissions || []).length,
  identity_status: d.source?.identity_status || "",
}));
writeFileSync(
  "exports/applicants.csv",
  toCsv(appRows, [
    "developer_id",
    "x_username",
    "github_username",
    "name",
    "project_count",
    "reply_count",
    "identity_status",
  ])
);

// projects csv (unique by url)
const projRows = uniqueProjects.map((pr) => ({
  project_name: pr.project_name,
  github: pr.github,
  developer_id: pr.developer_id,
  x_username: pr.x_username,
  github_username: pr.github_username || "",
  category: pr.category,
  stars:
    pr.github_metrics?.status === "ok"
      ? pr.github_metrics.stargazers_count
      : "",
  forks:
    pr.github_metrics?.status === "ok" ? pr.github_metrics.forks_count : "",
  language:
    pr.github_metrics?.status === "ok" ? pr.github_metrics.language || "" : "",
  created_at:
    pr.github_metrics?.status === "ok"
      ? (pr.github_metrics.created_at || "").slice(0, 10)
      : "",
  pushed_at:
    pr.github_metrics?.status === "ok"
      ? (pr.github_metrics.pushed_at || "").slice(0, 10)
      : "",
  deepseek_native: pr.deepseek_native ? "yes" : "no",
  description: (pr.description || "").replace(/\s+/g, " ").slice(0, 300),
}));
writeFileSync(
  "exports/projects.csv",
  toCsv(projRows, [
    "project_name",
    "github",
    "developer_id",
    "x_username",
    "github_username",
    "category",
    "stars",
    "forks",
    "language",
    "created_at",
    "pushed_at",
    "deepseek_native",
    "description",
  ])
);

// ---------- 5. Review queues ----------
const needGhId = a.applicants
  .filter(
    (d) => !d.github_username && (d.representative_projects || []).length > 0
  )
  .map((d) => {
    const owners = [
      ...new Set(
        (d.representative_projects || [])
          .map(
            (pr) =>
              pr.repo_owner_hint || pr.github_metrics?.owner_login || null
          )
          .filter(Boolean)
      ),
    ];
    return {
      x_username: d.x_username,
      developer_id: d.developer_id,
      projects: (d.representative_projects || []).map((p) => p.name).join("; "),
      repo_owner_hints: owners.join("; "),
      sample_reply: ((d.submissions || [])[0]?.text || "")
        .replace(/\s+/g, " ")
        .slice(0, 200),
    };
  })
  .sort((x, y) => x.x_username.localeCompare(y.x_username));

writeFileSync(
  "exports/review-missing-github-id.csv",
  toCsv(needGhId, [
    "x_username",
    "developer_id",
    "projects",
    "repo_owner_hints",
    "sample_reply",
  ])
);

const noProject = a.applicants
  .filter((d) => !(d.representative_projects || []).length)
  .map((d) => ({
    x_username: d.x_username,
    github_username: d.github_username || "",
    name: d.name || "",
    has_submission: (d.submissions || []).length > 0 ? "yes" : "no",
    sample_reply: ((d.submissions || [])[0]?.text || "")
      .replace(/\s+/g, " ")
      .slice(0, 200),
  }));
writeFileSync(
  "exports/review-no-project.csv",
  toCsv(noProject, [
    "x_username",
    "github_username",
    "name",
    "has_submission",
    "sample_reply",
  ])
);

const metrics404 = projList
  .filter((p) => p.github_metrics?.status === "not_found")
  .map((p) => ({
    project_name: p.project_name,
    github: p.github,
    developer_id: p.developer_id,
    x_username: p.x_username,
  }));
writeFileSync(
  "exports/review-github-404.csv",
  toCsv(metrics404, [
    "project_name",
    "github",
    "developer_id",
    "x_username",
  ])
);

// ---------- 6. Leaderboards markdown ----------
function topByStars(list, n = 30) {
  return list
    .filter((p) => p.github_metrics?.status === "ok")
    .sort(
      (x, y) =>
        (y.github_metrics.stargazers_count || 0) -
        (x.github_metrics.stargazers_count || 0)
    )
    .slice(0, n);
}

function mdTable(rows, headers) {
  const lines = [
    `| ${headers.map((h) => h.label).join(" | ")} |`,
    `| ${headers.map((h) => (h.align === "right" ? "---:" : "---")).join(" | ")} |`,
  ];
  for (const r of rows) {
    lines.push(`| ${headers.map((h) => r[h.key] ?? "").join(" | ")} |`);
  }
  return lines.join("\n");
}

const topStars = topByStars(uniqueProjects, 40).map((p, i) => ({
  rank: i + 1,
  project: `[${p.project_name}](${p.github})`,
  stars: p.github_metrics.stargazers_count,
  lang: p.github_metrics.language || "—",
  category: p.category,
  x: `[@${p.x_username}](https://x.com/${p.x_username})`,
  created: (p.github_metrics.created_at || "").slice(0, 10),
  pushed: (p.github_metrics.pushed_at || "").slice(0, 10),
}));

const byCatTop = {};
for (const pr of uniqueProjects) {
  const c = pr.category || "unclassified";
  if (!byCatTop[c]) byCatTop[c] = [];
  byCatTop[c].push(pr);
}
for (const c of Object.keys(byCatTop)) {
  byCatTop[c] = topByStars(byCatTop[c], 10);
}

let leaderboardMd = `# 项目榜单（snapshot \`${SNAPSHOT}\`）

按 GitHub Stars 排序；同一仓库 URL 只保留一条。指标为快照时点，非实时。

## 总榜 Top 40

${mdTable(topStars, [
  { key: "rank", label: "#", align: "right" },
  { key: "project", label: "项目" },
  { key: "stars", label: "Stars", align: "right" },
  { key: "lang", label: "语言" },
  { key: "category", label: "赛道" },
  { key: "x", label: "报名者" },
  { key: "created", label: "上线时间" },
  { key: "pushed", label: "最后更新" },
])}

## DeepSeek-native 相关（启发式）

${mdTable(
  topByStars(deepseekNative, 25).map((p, i) => ({
    rank: i + 1,
    project: `[${p.project_name}](${p.github})`,
    stars: p.github_metrics.stargazers_count,
    x: `@${p.x_username}`,
    desc: (p.description || "").replace(/\|/g, "\\|").slice(0, 80),
  })),
  [
    { key: "rank", label: "#", align: "right" },
    { key: "project", label: "项目" },
    { key: "stars", label: "Stars", align: "right" },
    { key: "x", label: "报名者" },
    { key: "desc", label: "简介" },
  ]
)}

## 分赛道 Top 10

`;

for (const [cat, list] of Object.entries(byCatTop).sort(
  (x, y) => y[1].length - x[1].length
)) {
  if (!list.length) continue;
  leaderboardMd += `\n### ${cat}（${catHist[cat] || 0} 个项目）\n\n`;
  leaderboardMd +=
    mdTable(
      list.map((p, i) => ({
        rank: i + 1,
        project: `[${p.project_name}](${p.github})`,
        stars: p.github_metrics?.stargazers_count ?? "—",
        lang: p.github_metrics?.language || "—",
        x: `@${p.x_username}`,
        created: (p.github_metrics?.created_at || "").slice(0, 10),
        pushed: (p.github_metrics?.pushed_at || "").slice(0, 10),
      })),
      [
        { key: "rank", label: "#", align: "right" },
        { key: "project", label: "项目" },
        { key: "stars", label: "Stars", align: "right" },
        { key: "lang", label: "语言" },
        { key: "x", label: "报名者" },
        { key: "created", label: "上线时间" },
        { key: "pushed", label: "最后更新" },
      ]
    ) + "\n";
}

writeFileSync("docs/analysis/leaderboards.md", leaderboardMd);

// ---------- leaderboards CSV (full, for BI) ----------
const leaderboardRows = topByStars(uniqueProjects, 100000).map((p, i) => ({
  rank: i + 1,
  project: p.project_name,
  stars: p.github_metrics?.stargazers_count ?? "",
  category: p.category || "unclassified",
  language: p.github_metrics?.language || "",
  created_at: (p.github_metrics?.created_at || "").slice(0, 10),
  pushed_at: (p.github_metrics?.pushed_at || "").slice(0, 10),
  x_username: p.x_username || "",
  project_role: p.project_role || "",
  deepseek_native: p.deepseek_native ? "1" : "",
}));
writeFileSync(
  "exports/leaderboards.csv",
  toCsv(leaderboardRows, [
    "rank",
    "project",
    "stars",
    "category",
    "language",
    "created_at",
    "pushed_at",
    "x_username",
    "project_role",
    "deepseek_native",
  ])
);

// ---------- 7. Ecosystem analysis (CN) ----------
const multi = a.applicants
  .filter((d) => (d.representative_projects || []).length >= 2)
  .sort(
    (x, y) =>
      (y.representative_projects?.length || 0) -
      (x.representative_projects?.length || 0)
  );

const analysis = `# Agent Harness 报名生态分析（离线 snapshot）

> Snapshot: \`${SNAPSHOT}\` · 数据层: \`data/applicants.json\`  
> **非官方、非录取名单**。星标为历史 snapshot，非实时。

## 1. 规模

| 指标 | 数量 |
|------|-----:|
| 原始 X 回复入库 | ${a.dataset.normalized_counts?.x_replies_raw ?? "—"} |
| 开发者记录 | **${a.applicants.length}** |
| 有代表作的开发者 | **${withProjects}** |
| 无代表作（表态/仅 ID/灌水等） | **${a.applicants.length - withProjects}** |
| 项目挂接记录 | **${projList.length}** |
| 不重复仓库 URL | **${uniqueProjects.length}** |
| 显式 GitHub 账号 | **${withGh}** (${((withGh / a.applicants.length) * 100).toFixed(1)}%) |
| DeepSeek-native 启发式命中 | **${deepseekNative.length}** |
| 有 metrics 的仓库 stars 合计 | **${starsSum.toLocaleString()}** |
| 有 metrics 仓库数 | **${starsN}** |

去重修复：本轮合并了 **${fix.deduped_project_rows}** 条重复项目行（${fix.developers_touched} 位开发者）。

## 2. 赛道分布（按不重复仓库）

| 类别 | 仓库数 |
|------|-----:|
${Object.entries(catHist)
  .sort((x, y) => y[1] - x[1])
  .map(([k, v]) => `| ${k} | ${v} |`)
  .join("\n")}

解读（保守）：

- **agent-harness / coding-agent / agent-orchestration** 仍是报名核心，符合招募帖定位。
- **skills / memory-context / agent-workspace** 构成第二梯队，反映「可插拔能力 + 工作台」热度。
- **unclassified** 仍有一定比例：描述为空或名称无法关键词归类，不强行贴标签。

## 3. 语言分布（GitHub primary language）

| 语言 | 仓库数 |
|------|-----:|
${Object.entries(langHist)
  .sort((x, y) => y[1] - x[1])
  .slice(0, 15)
  .map(([k, v]) => `| ${k} | ${v} |`)
  .join("\n")}

## 4. 影响力分层（不重复仓库，按 stars）

| 层 | 定义 | 数量 |
|----|------|-----:|
| S | ≥ 10,000★ | ${uniqueProjects.filter((p) => (p.github_metrics?.stargazers_count || 0) >= 10000).length} |
| A | 1,000–9,999★ | ${uniqueProjects.filter((p) => { const s=p.github_metrics?.stargazers_count||0; return s>=1000 && s<10000; }).length} |
| B | 100–999★ | ${uniqueProjects.filter((p) => { const s=p.github_metrics?.stargazers_count||0; return s>=100 && s<1000; }).length} |
| C | 1–99★ | ${uniqueProjects.filter((p) => { const s=p.github_metrics?.stargazers_count||0; return s>=1 && s<100; }).length} |
| Z | 0★ 或无 metrics | ${uniqueProjects.filter((p) => !p.github_metrics || p.github_metrics.status!=="ok" || (p.github_metrics.stargazers_count||0)===0).length} |

总榜与分赛道榜见 [leaderboards.md](./leaderboards.md)。

## 5. DeepSeek-native 信号

启发式关键词（名称/描述/topics 含 deepseek、reasonix、dscode 等）命中 **${deepseekNative.length}** 个不重复仓库。  
这不代表官方背书，只说明社区已出现一批「围绕 DeepSeek 模型适配」的自建工具链。

Top 命中见 leaderboards 专节。

## 6. 多项目报名者

共 **${multi.length}** 人挂接 ≥2 个仓库。Top 15：

${mdTable(
  multi.slice(0, 15).map((d) => ({
    x: `@${d.x_username}`,
    n: d.representative_projects.length,
    gh: d.github_username || "—",
    projects: d.representative_projects
      .map((p) => p.name)
      .join(", ")
      .slice(0, 80),
  })),
  [
    { key: "x", label: "X" },
    { key: "n", label: "Projects", align: "right" },
    { key: "gh", label: "GitHub" },
    { key: "projects", label: "Repos" },
  ]
)}

## 7. 数据缺口（诚实）

| 缺口 | 数量 | 说明 |
|------|-----:|------|
| 有项目但无显式 GitHub 账号 | ${needGhId.length} | 见 \`exports/review-missing-github-id.csv\`；**不**用 owner 冒充 |
| 无项目记录 | ${noProject.length} | 见 \`exports/review-no-project.csv\` |
| 仓库 404 | ${metrics404.length} | 见 \`exports/review-github-404.csv\` |
| 无 GitHub 描述 | ${uniqueProjects.filter((p) => !p.description).length} | 上游为空 |
| unclassified | ${catHist.unclassified || 0} | 宁可空着不硬猜 |

## 8. 使用建议

1. 机器分析优先读 \`data/applicants.json\`（canonical）。  
2. 表格分析用 \`exports/*.csv\`。  
3. 引用 stars 时务必写清 snapshot 时间。  
4. 需要更新时：**新 snapshot**，不要静默覆盖理解成实时榜。

## 9. 导出索引

| 文件 | 内容 |
|------|------|
| [exports/applicants.csv](../../exports/applicants.csv) | 开发者表 |
| [exports/projects.csv](../../exports/projects.csv) | 去重项目表 |
| [exports/review-missing-github-id.csv](../../exports/review-missing-github-id.csv) | 待确认 GH 身份 |
| [exports/review-no-project.csv](../../exports/review-no-project.csv) | 无仓库记录 |
| [exports/review-github-404.csv](../../exports/review-github-404.csv) | 404 仓库 |
| [leaderboards.md](./leaderboards.md) | 总榜 / 赛道榜 |
`;

writeFileSync("docs/analysis/ecosystem-report.md", analysis);

// ---------- 8. Review queues markdown ----------
const reviewMd = `# 人工待确认清单（离线）

Snapshot: \`${SNAPSHOT}\`

## A. 有项目但无显式 GitHub 账号（${needGhId.length}）

规则：正文未出现可解析的 GitHub ID；\`repo_owner_hint\` **仅供参考，不能直接当身份**。

完整表：[\`exports/review-missing-github-id.csv\`](../../exports/review-missing-github-id.csv)

前 40 条预览：

${mdTable(
  needGhId.slice(0, 40).map((r) => ({
    x: `@${r.x_username}`,
    projects: r.projects.slice(0, 60),
    owners: r.repo_owner_hints.slice(0, 40) || "—",
  })),
  [
    { key: "x", label: "X" },
    { key: "projects", label: "项目" },
    { key: "owners", label: "仓库 owner 提示" },
  ]
)}

## B. 无代表作记录（${noProject.length}）

含：仅表态、仅 GitHub 主页、灌水、未贴链接等。

完整表：[\`exports/review-no-project.csv\`](../../exports/review-no-project.csv)

## C. GitHub 404（${metrics404.length}）

${mdTable(
  metrics404.map((r) => ({
    project: r.project_name,
    x: `@${r.x_username}`,
    url: r.github,
  })),
  [
    { key: "project", label: "项目" },
    { key: "x", label: "X" },
    { key: "url", label: "链接" },
  ]
)}
`;
writeFileSync("docs/analysis/review-queues.md", reviewMd);

// ---------- 9. Consistency check ----------
const devFiles = existsSync("developers")
  ? readdirSync("developers").filter((f) => f.endsWith(".md") && f !== "README.md")
  : [];
const expectedDevFiles = new Set(
  a.applicants.map((d) => `x-${d.x_username}.md`)
);
const orphanPages = devFiles.filter((f) => !expectedDevFiles.has(f));
const missingPages = [...expectedDevFiles].filter((f) => !devFiles.includes(f));

// projects index developer_id validity
const devIds = new Set(a.applicants.map((d) => d.developer_id));
const badLinks = projList.filter((p) => !devIds.has(p.developer_id));

const consistency = {
  applicants: a.applicants.length,
  project_rows: projList.length,
  unique_urls: uniqueProjects.length,
  developer_md_files: devFiles.length,
  orphan_md_pages: orphanPages.length,
  missing_md_pages: missingPages.length,
  bad_project_developer_links: badLinks.length,
  dedupe: fix,
};

writeFileSync(
  "docs/analysis/consistency-check.json",
  JSON.stringify(consistency, null, 2) + "\n"
);

// ---------- 10. Analysis README ----------
writeFileSync(
  "docs/analysis/README.md",
  `# 分析结果（离线）

Snapshot: \`${SNAPSHOT}\` · 生成时间: ${a.dataset.finalized_at}

| 文档 | 说明 |
|------|------|
| [ecosystem-report.md](./ecosystem-report.md) | 中文生态分析总报告 |
| [leaderboards.md](./leaderboards.md) | Stars 总榜 / 赛道榜 / DeepSeek-native |
| [review-queues.md](./review-queues.md) | 人工待确认清单 |
| [consistency-check.json](./consistency-check.json) | 一致性检查结果 |

CSV 导出在仓库根目录 [\`exports/\`](../../exports/)。
`
);

// ---------- 11. exports README ----------
writeFileSync(
  "exports/README.md",
  `# 导出文件

供表格 / BI 工具使用的离线 CSV。快照: \`${SNAPSHOT}\`。

| 文件 | 行数（约） | 说明 |
|------|-----------:|------|
| applicants.csv | ${appRows.length} | 每位开发者一行 |
| projects.csv | ${projRows.length} | 每个不重复仓库一行 |
| leaderboards.csv | ${leaderboardRows.length} | 全量榜单（Stars 排序，含时间列） |
| review-missing-github-id.csv | ${needGhId.length} | 有项目但无显式 GitHub ID |
| review-no-project.csv | ${noProject.length} | 无代表项目 |
| review-github-404.csv | ${metrics404.length} | GitHub API 404 |
`
);

// light regen of developers README stats line only if offline-complete already made pages
if (missingPages.length) {
  console.error(
    "warning: missing developer pages",
    missingPages.length,
    missingPages.slice(0, 5)
  );
}

console.log(
  JSON.stringify(
    {
      snapshot: SNAPSHOT,
      fix,
      developers: a.applicants.length,
      project_rows: projList.length,
      unique_urls: uniqueProjects.length,
      with_github_username: withGh,
      need_gh_id_review: needGhId.length,
      no_project: noProject.length,
      metrics_404: metrics404.length,
      deepseek_native: deepseekNative.length,
      consistency,
      outputs: [
        "docs/analysis/ecosystem-report.md",
        "docs/analysis/leaderboards.md",
        "docs/analysis/review-queues.md",
        "exports/*.csv",
      ],
    },
    null,
    2
  )
);
