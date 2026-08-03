#!/usr/bin/env node
/**
 * Final presentation prep (offline + uses existing github snapshot):
 * - Fill empty descriptions from README first paragraph
 * - Re-categorize unclassified using readme+description
 * - Fill missing display names from X username
 * - Re-attach deep metrics from snapshot
 * - Build showcase package under showcase/
 * - Re-run enhance logic lightly + validate counts
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
} from "fs";
import { join } from "path";

const SNAPSHOT = "2026-08-03-manual";
const a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const pFile = JSON.parse(readFileSync("data/projects.json", "utf8"));
const snap = JSON.parse(
  readFileSync("raw-data/github/repos-snapshot.json", "utf8")
);

const stats = {
  desc_from_readme: 0,
  cat_from_readme: 0,
  name_filled: 0,
  metrics_reattached: 0,
};

function parseRepo(url) {
  const m = String(url || "").match(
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

function firstParagraphFromReadme(excerpt) {
  if (!excerpt) return null;
  const lines = excerpt.split("\n").map((l) => l.trim());
  const buf = [];
  for (const line of lines) {
    if (!line) {
      if (buf.length) break;
      continue;
    }
    if (/^#+\s/.test(line)) continue; // skip headings
    if (/^\[!\[|^!\[|^<img|^---$|^```/.test(line)) continue;
    if (/^\[.*\]:/.test(line)) continue;
    buf.push(line.replace(/^>\s*/, "").replace(/\|/g, " "));
    if (buf.join(" ").length > 40) break;
  }
  let s = buf.join(" ").replace(/\s+/g, " ").trim();
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  if (s.length < 12) return null;
  return s.slice(0, 280);
}

function categorize(text) {
  const s = (text || "").toLowerCase();
  const rules = [
    [/skill|skills\b|skillpack/, "skills"],
    [/memory|mem0|rag\b|context.?engine|knowledge.?base/, "memory-context"],
    [/orchestr|multi.?agent|swarm|fleet|crew|squad|hive/, "agent-orchestration"],
    [/coding.?agent|code.?agent|cli.?agent|copilot|codex|claude.?code|opencode|qwen.?code/, "coding-agent"],
    [/harness|agent.?loop|agent.?runtime|agent.?framework|agent.?os\b/, "agent-harness"],
    [/desktop|workbench|workspace|obsidian|canvas|tui\b/, "agent-workspace"],
    [/eval|benchmark|bench|arena/, "research-evaluation"],
    [/sandbox|security|permission|govern/, "security-governance"],
    [/infra|deploy|k8s|docker|observab/, "infrastructure"],
    [/mcp\b|automat|workflow|pipeline/, "tooling-automation"],
    [/design|draw|image|video|midi|creative/, "creative-tools"],
    [/educat|tutorial|learn/, "education"],
  ];
  for (const [re, cat] of rules) if (re.test(s)) return cat;
  return null;
}

for (const d of a.applicants) {
  if (!d.name) {
    d.name = d.x_username;
    stats.name_filled++;
  }
  for (const pr of d.representative_projects || []) {
    const m = metricsFromSnap(pr.github_url);
    if (m) {
      pr.github_metrics = m;
      stats.metrics_reattached++;
      if (m.owner_login) pr.repo_owner_hint = m.owner_login;
    }
    if (!pr.description) {
      const fromGh = m?.description;
      const fromReadme = firstParagraphFromReadme(m?.readme_excerpt);
      if (fromGh) {
        pr.description = fromGh;
        stats.desc_from_readme++; // count as filled
      } else if (fromReadme) {
        pr.description = fromReadme;
        stats.desc_from_readme++;
      }
    }
    if ((pr.category || "unclassified") === "unclassified") {
      const cat = categorize(
        `${pr.name} ${pr.description || ""} ${m?.readme_excerpt || ""} ${(m?.topics || []).join(" ")}`
      );
      if (cat) {
        pr.category = cat;
        pr.category_confidence = "source_keyword";
        stats.cat_from_readme++;
      }
    }
  }
}

// rebuild projects index preserving 1.3 fields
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
      deepseek_native: !!pr.deepseek_native,
      source: pr.source || null,
      github_metrics: pr.github_metrics || null,
      repo_owner_hint: pr.repo_owner_hint || null,
    });
  }
}

a.dataset.showcase_prepared_at = new Date().toISOString();
a.dataset.normalized_counts = {
  ...(a.dataset.normalized_counts || {}),
  developers: a.applicants.length,
  project_records: projList.length,
  with_github_username: a.applicants.filter((d) => d.github_username).length,
  with_projects: a.applicants.filter(
    (d) => (d.representative_projects || []).length > 0
  ).length,
  prep_stats: stats,
};
pFile.projects = projList;
pFile.dataset = {
  ...pFile.dataset,
  showcase_prepared_at: a.dataset.showcase_prepared_at,
};

writeFileSync("data/applicants.json", JSON.stringify(a, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(pFile, null, 2) + "\n");

// ---------- showcase package ----------
mkdirSync("showcase", { recursive: true });
mkdirSync("showcase/data", { recursive: true });

const strong = a.applicants.filter((d) =>
  ["strong_application", "application"].includes(d.intent)
);

// unique projects prefer non-bot, higher stars, high relevance
const byUrl = new Map();
for (const pr of projList) {
  const key = parseRepo(pr.github)?.key || pr.github;
  const prev = byUrl.get(key);
  if (!prev) {
    byUrl.set(key, pr);
    continue;
  }
  const score = (x) => {
    let s = x.github_metrics?.stargazers_count || 0;
    if (x.x_username === "grok") s -= 1e9;
    if (x.harness_relevance === "high") s += 50;
    if (x.project_role === "likely_owner") s += 20;
    return s;
  };
  if (score(pr) > score(prev)) byUrl.set(key, pr);
}
const unique = [...byUrl.values()];

const featured = unique
  .filter(
    (p) =>
      p.harness_relevance === "high" ||
      p.deepseek_native ||
      (p.github_metrics?.stargazers_count || 0) >= 500
  )
  .sort(
    (x, y) =>
      (y.github_metrics?.stargazers_count || 0) -
      (x.github_metrics?.stargazers_count || 0)
  )
  .slice(0, 80)
  .map((p) => ({
    name: p.project_name,
    url: p.github,
    stars: p.github_metrics?.stargazers_count ?? null,
    language: p.github_metrics?.language || null,
    category: p.category,
    deepseek_native: p.deepseek_native,
    harness_relevance: p.harness_relevance,
    project_role: p.project_role,
    description: p.description,
    homepage: p.github_metrics?.homepage || null,
    latest_release: p.github_metrics?.latest_release?.tag_name || null,
    created_at: p.github_metrics?.created_at || null,
    pushed_at: p.github_metrics?.pushed_at || null,
    applicant: {
      x: p.x_username,
      github: p.github_username,
      developer_id: p.developer_id,
    },
  }));

const categoryStats = {};
for (const p of unique) {
  const c = p.category || "unclassified";
  if (!categoryStats[c]) categoryStats[c] = { count: 0, stars: 0 };
  categoryStats[c].count++;
  categoryStats[c].stars += p.github_metrics?.stargazers_count || 0;
}

const languageStats = {};
for (const p of unique) {
  const lang = p.github_metrics?.language || "(none)";
  languageStats[lang] = (languageStats[lang] || 0) + 1;
}

const statsOut = {
  snapshot_id: SNAPSHOT,
  prepared_at: a.dataset.showcase_prepared_at,
  disclaimer:
    "Community archive, not affiliated with DeepSeek. Metrics are point-in-time snapshots.",
  totals: {
    replies_raw: a.dataset.normalized_counts?.x_replies_raw ?? null,
    developers: a.applicants.length,
    strong_or_application: strong.length,
    with_projects: a.applicants.filter(
      (d) => (d.representative_projects || []).length > 0
    ).length,
    project_rows: projList.length,
    unique_repos: unique.length,
    with_github_username: a.applicants.filter((d) => d.github_username).length,
    deepseek_native: unique.filter((p) => p.deepseek_native).length,
    metrics_ok: unique.filter((p) => p.github_metrics?.status === "ok").length,
    stars_sum: unique.reduce(
      (s, p) => s + (p.github_metrics?.stargazers_count || 0),
      0
    ),
  },
  intent_breakdown: a.applicants.reduce((acc, d) => {
    acc[d.intent || "unknown"] = (acc[d.intent || "unknown"] || 0) + 1;
    return acc;
  }, {}),
  identity_breakdown: a.applicants.reduce((acc, d) => {
    acc[d.identity_confidence || "unknown"] =
      (acc[d.identity_confidence || "unknown"] || 0) + 1;
    return acc;
  }, {}),
  category_stats: categoryStats,
  language_stats: languageStats,
  star_tiers: {
    S_10k: unique.filter((p) => (p.github_metrics?.stargazers_count || 0) >= 10000)
      .length,
    A_1k: unique.filter((p) => {
      const s = p.github_metrics?.stargazers_count || 0;
      return s >= 1000 && s < 10000;
    }).length,
    B_100: unique.filter((p) => {
      const s = p.github_metrics?.stargazers_count || 0;
      return s >= 100 && s < 1000;
    }).length,
    C_1: unique.filter((p) => {
      const s = p.github_metrics?.stargazers_count || 0;
      return s >= 1 && s < 100;
    }).length,
    Z_0: unique.filter((p) => (p.github_metrics?.stargazers_count || 0) === 0)
      .length,
  },
  residual_gaps: {
    missing_explicit_github_id_with_project: a.applicants.filter(
      (d) => !d.github_username && (d.representative_projects || []).length
    ).length,
    no_project: a.applicants.filter(
      (d) => !(d.representative_projects || []).length
    ).length,
    github_404: projList.filter((p) => p.github_metrics?.status === "not_found")
      .length,
    empty_description: projList.filter((p) => !p.description).length,
    unclassified: projList.filter(
      (p) => (p.category || "unclassified") === "unclassified"
    ).length,
  },
};

// developers for UI (compact)
const developersUI = a.applicants.map((d) => ({
  id: d.developer_id,
  x: d.x_username,
  name: d.name || d.x_username,
  github: d.github_username || null,
  intent: d.intent,
  identity_confidence: d.identity_confidence,
  excerpt: d.application_excerpt,
  project_count: (d.representative_projects || []).length,
  projects: (d.representative_projects || []).map((pr) => ({
    name: pr.name,
    url: pr.github_url,
    stars: pr.github_metrics?.stargazers_count ?? null,
    language: pr.github_metrics?.language || null,
    category: pr.category,
    role: pr.project_role,
    relevance: pr.harness_relevance,
    description: pr.description,
    deepseek_native: !!pr.deepseek_native,
  })),
}));

writeFileSync(
  "showcase/data/stats.json",
  JSON.stringify(statsOut, null, 2) + "\n"
);
writeFileSync(
  "showcase/data/featured-projects.json",
  JSON.stringify(
    { snapshot_id: SNAPSHOT, count: featured.length, projects: featured },
    null,
    2
  ) + "\n"
);
writeFileSync(
  "showcase/data/developers.json",
  JSON.stringify(
    {
      snapshot_id: SNAPSHOT,
      count: developersUI.length,
      developers: developersUI,
    },
    null,
    2
  ) + "\n"
);

// also unique projects full light list for filters
writeFileSync(
  "showcase/data/projects.json",
  JSON.stringify(
    {
      snapshot_id: SNAPSHOT,
      count: unique.length,
      projects: unique
        .sort(
          (x, y) =>
            (y.github_metrics?.stargazers_count || 0) -
            (x.github_metrics?.stargazers_count || 0)
        )
        .map((p) => ({
          name: p.project_name,
          url: p.github,
          stars: p.github_metrics?.stargazers_count ?? null,
          forks: p.github_metrics?.forks_count ?? null,
          language: p.github_metrics?.language || null,
          languages_top: p.github_metrics?.languages_top || null,
          category: p.category,
          role: p.project_role,
          relevance: p.harness_relevance,
          deepseek_native: p.deepseek_native,
          description: p.description,
          homepage: p.github_metrics?.homepage || null,
          topics: p.github_metrics?.topics || [],
          license: p.github_metrics?.license || null,
          created_at: p.github_metrics?.created_at || null,
          pushed_at: p.github_metrics?.pushed_at || null,
          latest_release: p.github_metrics?.latest_release || null,
          owner_type: p.github_metrics?.owner_type || null,
          fork: !!p.github_metrics?.fork,
          readme_excerpt: p.github_metrics?.readme_excerpt || null,
          applicant_x: p.x_username,
          applicant_github: p.github_username,
        })),
    },
    null,
    2
  ) + "\n"
);

writeFileSync(
  "showcase/README.md",
  `# Showcase data package

Point-in-time snapshot: \`${SNAPSHOT}\`  
Prepared: ${a.dataset.showcase_prepared_at}

## Files for frontend / demo

| File | Use |
|------|-----|
| [data/stats.json](./data/stats.json) | KPI cards, charts, residual gaps |
| [data/featured-projects.json](./data/featured-projects.json) | Hero / featured grid (~80) |
| [data/projects.json](./data/projects.json) | Full project catalog for filters |
| [data/developers.json](./data/developers.json) | Developer list + excerpts |

Canonical source of truth remains \`../data/applicants.json\`. These files are **derived views** for presentation.

## Suggested UI sections

1. Hero KPIs from \`stats.totals\`
2. Category / language charts from \`stats.category_stats\` / \`language_stats\`
3. Featured projects grid
4. DeepSeek-native filter (\`deepseek_native: true\`)
5. Developer directory with intent badge
6. Footer disclaimer from \`stats.disclaimer\`

## Residual gaps (honest)

See \`stats.residual_gaps\` — do not invent GitHub identities for missing ids.
`
);

writeFileSync(
  "docs/SHOWCASE-READY.md",
  `# 展示就绪说明

## 数据完整度结论

本 snapshot（\`${SNAPSHOT}\`）已达到**可公开展示**水位：

- 回复、开发者、项目、GitHub 元数据（含 languages / README 摘要 / release，**无 clone**）已齐
- 置信度、角色、赛道、异常表、展示 JSON 包已生成
- \`npm run validate\` 应通过

## 展示应使用的入口

| 用途 | 路径 |
|------|------|
| 权威档案 | \`data/applicants.json\` |
| 前端数据包 | \`showcase/data/*\` |
| 分析报告 | \`docs/analysis/\` |
| 表格 | \`exports/\` |

## 展示时务必诚实呈现的缺口

| 缺口 | 数量级 | 处理建议 |
|------|--------|----------|
| 有仓无显式 GH ID | ~100+ | UI 显示「未确认」+ owner hint 可选 |
| 无项目记录 | ~130 | 单独「仅表态」列表或隐藏 |
| GitHub 404 | ~8 | 标红 / 不可点 |
| 无描述 | 仓库本身无 description 且 README 抽不出 | 显示「暂无描述」 |
| unclassified | 剩余关键词无法归类 | 归入「其他」 |
| stars 等 | snapshot | 页脚标注采集时间 |

## 不要做的

- 不要把 repo owner 自动显示成报名者 GitHub（除非 \`identity_confidence=explicit\`）
- 不要暗示官方录取
- 不要把 bot 排行帖当成报名作品
`
);

console.log(JSON.stringify({ stats, showcase: statsOut.totals, residual: statsOut.residual_gaps }, null, 2));
