#!/usr/bin/env node
/**
 * Final presentation prep (offline + uses existing github snapshots):
 * - Fill / improve objective descriptions from GitHub description + README
 * - Extract homepage / docs / demo links (GitHub field + README heuristics)
 * - Attach GitHub user profiles (blog/website, bio, company, location…)
 * - Re-categorize unclassified using readme+description+topics
 * - Re-attach deep metrics from repo snapshot
 * - Build showcase package under showcase/ and sync site/data/
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  cpSync,
} from "fs";
import { join } from "path";
import { categorizeCategory } from "./lib/categories.mjs";
import {
  pickObjectiveDescription,
  extractExternalLinks,
  firstParagraphFromReadme,
} from "./lib/project-enrich.mjs";

const SNAPSHOT = "2026-08-03-manual";
const a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const pFile = JSON.parse(readFileSync("data/projects.json", "utf8"));
const snap = JSON.parse(
  readFileSync("raw-data/github/repos-snapshot.json", "utf8")
);

let usersSnap = { users: {} };
if (existsSync("raw-data/github/users-snapshot.json")) {
  try {
    usersSnap = JSON.parse(
      readFileSync("raw-data/github/users-snapshot.json", "utf8")
    );
  } catch {
    usersSnap = { users: {} };
  }
}

const stats = {
  desc_improved: 0,
  desc_from_readme: 0,
  cat_from_readme: 0,
  name_filled: 0,
  metrics_reattached: 0,
  homepage_github: 0,
  homepage_from_readme: 0,
  docs_found: 0,
  user_profiles_attached: 0,
  bio_filled: 0,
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
    homepage: r.homepage || null,
    topics: r.topics || [],
    license: r.license ?? null,
    has_discussions: r.has_discussions ?? null,
    visibility: r.visibility || null,
    latest_release: r.latest_release || null,
    readme_excerpt: r.readme?.excerpt || null,
    readme_name: r.readme?.name || null,
  };
}

function userProfile(login) {
  if (!login) return null;
  const u = usersSnap.users?.[String(login).toLowerCase()];
  if (!u || u.status !== "ok") return null;
  return {
    login: u.login,
    name: u.name || null,
    bio: u.bio || null,
    website: u.website || null,
    blog_raw: u.blog || null,
    company: u.company || null,
    location: u.location || null,
    twitter_username: u.twitter_username || null,
    avatar_url: u.avatar_url || null,
    html_url: u.html_url || null,
    public_repos: u.public_repos ?? null,
    followers: u.followers ?? null,
    fetched_at: u.fetched_at || null,
  };
}

for (const d of a.applicants) {
  if (!d.name) {
    d.name = d.x_username;
    stats.name_filled++;
  }

  // Attach GitHub user profile (blog / bio / company …) when explicit GH id exists
  const up = userProfile(d.github_username);
  if (up) {
    d.github_profile = up;
    stats.user_profiles_attached++;
    if (!d.bio && up.bio) {
      d.bio = up.bio;
      stats.bio_filled++;
    }
    // Prefer GitHub display name only when applicant name is just the x handle
    if (
      up.name &&
      d.name &&
      d.name.toLowerCase() === String(d.x_username).toLowerCase()
    ) {
      d.name = up.name;
    }
    if (!d.github_profile_url && up.html_url) {
      d.github_profile_url = up.html_url;
    }
  } else if (d.github_username) {
    d.github_profile = d.github_profile || null;
  }

  // Stable profile links (no API)
  d.x_profile_url = `https://x.com/${d.x_username}`;
  if (d.github_username && !d.github_profile_url) {
    d.github_profile_url = `https://github.com/${d.github_username}`;
  }

  for (const pr of d.representative_projects || []) {
    const m = metricsFromSnap(pr.github_url);
    if (m) {
      pr.github_metrics = m;
      stats.metrics_reattached++;
      if (m.owner_login) pr.repo_owner_hint = m.owner_login;
    }

    // Objective description: prefer GitHub repo description / README prose
    const before = pr.description || "";
    const picked = pickObjectiveDescription({
      current: pr.description,
      ghDescription: m?.description,
      readmeExcerpt: m?.readme_excerpt,
    });
    if (picked.description) {
      if (!before) {
        pr.description = picked.description;
        stats.desc_from_readme++;
      } else if (
        picked.source === "github_description" &&
        m?.description &&
        before !== m.description &&
        (before.length < 40 ||
          /报名|内测|申请|私信/.test(before) ||
          before.length + 30 < m.description.length)
      ) {
        pr.description = m.description.slice(0, 400);
        stats.desc_improved++;
      }
      pr.description_source = picked.source;
    }

    // Homepage / docs / demos
    const links = extractExternalLinks({
      homepage: m?.homepage || pr.homepage || null,
      readmeExcerpt: m?.readme_excerpt,
      githubUrl: pr.github_url,
    });
    pr.homepage = links.homepage;
    pr.homepage_source = links.homepage_source;
    pr.docs_url = links.docs_url;
    pr.demo_urls = links.demo_urls?.length ? links.demo_urls : null;
    pr.extra_links = links.extra_links?.length ? links.extra_links : null;
    if (links.homepage_source === "github_field") stats.homepage_github++;
    else if (links.homepage) stats.homepage_from_readme++;
    if (links.docs_url) stats.docs_found++;

    // Mirror onto metrics for consumers that only read github_metrics
    if (m && m.status === "ok") {
      if (links.homepage && !m.homepage) m.homepage = links.homepage;
      m.docs_url = links.docs_url;
      m.demo_urls = pr.demo_urls;
    }

    if ((pr.category || "unclassified") === "unclassified") {
      const cat = categorizeCategory(
        `${pr.name} ${pr.description || ""} ${m?.readme_excerpt || ""} ${(m?.topics || []).join(" ")}`
      );
      if (cat) {
        pr.category = cat;
        pr.category_confidence = "source_keyword";
        stats.cat_from_readme++;
      } else {
        pr.category = "unclassified";
        pr.category_confidence = "unclassified";
      }
    }
  }
}

// rebuild projects index preserving 1.3+ fields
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
      description_source: pr.description_source || null,
      homepage: pr.homepage || null,
      homepage_source: pr.homepage_source || null,
      docs_url: pr.docs_url || null,
      demo_urls: pr.demo_urls || null,
      extra_links: pr.extra_links || null,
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
  with_homepage: projList.filter((p) => p.homepage).length,
  with_docs_url: projList.filter((p) => p.docs_url).length,
  with_github_profile: a.applicants.filter((d) => d.github_profile?.login)
    .length,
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
    if (x.homepage) s += 5;
    return s;
  };
  if (score(pr) > score(prev)) byUrl.set(key, pr);
}
const unique = [...byUrl.values()];

function projectShowcase(p) {
  return {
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
    description_source: p.description_source || null,
    homepage: p.homepage || p.github_metrics?.homepage || null,
    homepage_source: p.homepage_source || null,
    docs_url: p.docs_url || null,
    demo_urls: p.demo_urls || null,
    extra_links: p.extra_links || null,
    topics: p.github_metrics?.topics || [],
    license: p.github_metrics?.license || null,
    created_at: p.github_metrics?.created_at || null,
    pushed_at: p.github_metrics?.pushed_at || null,
    latest_release: p.github_metrics?.latest_release || null,
    owner_type: p.github_metrics?.owner_type || null,
    fork: !!p.github_metrics?.fork,
    default_branch: p.github_metrics?.default_branch || null,
    readme_excerpt: p.github_metrics?.readme_excerpt || null,
    applicant_x: p.x_username,
    applicant_github: p.github_username,
  };
}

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
  .map((p) => {
    const base = projectShowcase(p);
    return {
      name: base.name,
      url: base.url,
      stars: base.stars,
      language: base.language,
      category: base.category,
      deepseek_native: base.deepseek_native,
      harness_relevance: p.harness_relevance,
      project_role: p.project_role,
      description: base.description,
      homepage: base.homepage,
      docs_url: base.docs_url,
      latest_release: base.latest_release?.tag_name || null,
      created_at: base.created_at,
      pushed_at: base.pushed_at,
      applicant: {
        x: p.x_username,
        github: p.github_username,
        developer_id: p.developer_id,
      },
    };
  });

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

const withHomepage = unique.filter((p) => p.homepage || p.github_metrics?.homepage);
const withDocs = unique.filter((p) => p.docs_url);
const withProfile = a.applicants.filter((d) => d.github_profile?.login);

const statsOut = {
  snapshot_id: SNAPSHOT,
  prepared_at: a.dataset.showcase_prepared_at,
  disclaimer:
    "社区维护档案，与 DeepSeek 无关。指标为快照时点数据，非实时。项目主页/简介来自 GitHub 公开字段与 README 启发式抽取，非人工背书。",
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
    with_github_profile: withProfile.length,
    with_homepage: withHomepage.length,
    with_docs_url: withDocs.length,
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
    no_homepage: unique.length - withHomepage.length,
  },
  prep_stats: stats,
};

// developers for UI (richer)
const developersUI = a.applicants.map((d) => {
  const gp = d.github_profile || null;
  return {
    id: d.developer_id,
    x: d.x_username,
    name: d.name || d.x_username,
    github: d.github_username || null,
    intent: d.intent,
    identity_confidence: d.identity_confidence,
    excerpt: d.application_excerpt,
    bio: d.bio || gp?.bio || null,
    website: gp?.website || null,
    company: gp?.company || null,
    location: gp?.location || null,
    twitter: gp?.twitter_username || null,
    avatar_url: gp?.avatar_url || null,
    x_url: d.x_profile_url || `https://x.com/${d.x_username}`,
    github_url: d.github_profile_url || null,
    public_repos: gp?.public_repos ?? null,
    followers: gp?.followers ?? null,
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
      homepage: pr.homepage || null,
      docs_url: pr.docs_url || null,
      deepseek_native: !!pr.deepseek_native,
    })),
  };
});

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
        .map(projectShowcase),
    },
    null,
    2
  ) + "\n"
);

writeFileSync(
  "showcase/README.md",
  `# 展示数据包

时点快照：\`${SNAPSHOT}\`  
生成时间：${a.dataset.showcase_prepared_at}

## 前端 / 演示用文件

| 文件 | 用途 |
|------|------|
| [data/stats.json](./data/stats.json) | KPI 卡片、图表、剩余缺口 |
| [data/featured-projects.json](./data/featured-projects.json) | Hero / 精选网格（约 80 个） |
| [data/projects.json](./data/projects.json) | 全量项目目录（含 homepage / docs / README 摘录） |
| [data/developers.json](./data/developers.json) | 开发者列表 + 摘录 + GitHub 公开资料（website/bio） |

权威数据源仍是 \`../data/applicants.json\`。这些文件是**派生视图**，只用于展示。

运行 \`npm run prep-showcase\` 或 \`npm run site:sync\` 会同步到 [\`../site/data/\`](../site/data/)（Cloudflare Pages 静态站）。

## 丰富字段说明

- **项目简介**：优先 GitHub repository description，其次 README 首段启发式，再次报名原文
- **项目主页 / 文档**：GitHub \`homepage\` 字段 + README 标签/链接抽取（非人工核验）
- **开发者 website/bio**：来自 GitHub User API 公开资料快照（\`raw-data/github/users-snapshot.json\`）

## 展示站区块（已实现于 site/）

1. Hero KPI（\`stats.totals\`，含主页覆盖等）
2. 赛道 / 语言图表
3. 精选项目网格（主页徽章）
4. DeepSeek-native / 有主页筛选
5. 开发者目录（website、bio、公司/地区）
6. 项目详情：官网、文档、Topics、README 摘录
7. 页脚免责声明 + 档案更新日期
`
);

writeFileSync(
  "docs/SHOWCASE-READY.md",
  `# 展示就绪说明

## 数据完整度结论

本 snapshot（\`${SNAPSHOT}\`）已达到**可公开展示**水位：

- 回复、开发者、项目、GitHub 元数据（含 languages / README 摘要 / release，**无 clone**）已齐
- 开发者 GitHub 公开资料（bio / website / company / location）已挂接
- 项目主页 / 文档链接 / 客观简介已尽量从公开字段与 README 抽取
- 置信度、角色、赛道、异常表、展示 JSON 包已生成
- \`npm run validate\` 应通过

## 展示应使用的入口

| 用途 | 路径 |
|------|------|
| 权威档案 | \`data/applicants.json\` |
| 前端数据包 | \`showcase/data/*\` |
| 展示站（CF Pages） | \`site/\`（运行时读 \`site/data/*\`） |
| 分析报告 | \`docs/analysis/\` |
| 表格 | \`exports/\` |

## 展示时务必诚实呈现的缺口

| 缺口 | 处理建议 |
|------|----------|
| 有仓无显式 GH ID | UI 显示「未确认」 |
| 无项目记录 | 「仅表态」或隐藏 |
| 无 homepage | 不显示主页按钮，勿编造 |
| GitHub 404 | 标红 / 不可点 |
| 简介启发式错误 | 页脚注明来源为公开字段/README 抽取 |

## 不要做的

- 不要把 repo owner 自动显示成报名者 GitHub（除非 \`identity_confidence=explicit\`）
- 不要暗示官方录取
- 不要把 bot 排行帖当成报名作品
- 不要把 README 里任意链接都标成「官网」而不经启发式过滤
`
);

// 同步展示站静态数据（Cloudflare Pages 根目录 site/）
mkdirSync("site/data", { recursive: true });
for (const f of [
  "stats.json",
  "featured-projects.json",
  "projects.json",
  "developers.json",
]) {
  cpSync(join("showcase/data", f), join("site/data", f));
}

console.log(
  JSON.stringify(
    { stats, showcase: statsOut.totals, residual: statsOut.residual_gaps },
    null,
    2
  )
);
console.log("site/data synced from showcase/data");
