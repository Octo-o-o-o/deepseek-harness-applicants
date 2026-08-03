#!/usr/bin/env node
/**
 * Offline completion pass (no X API):
 * 1. Stronger github_username extraction from submissions / reply text
 * 2. Fill empty project descriptions from github_metrics
 * 3. Re-categorize unclassified projects via conservative keywords
 * 4. Optional: attach repo_owner_hint from metrics (NOT promoted to github_username)
 * 5. Rebuild projects index + developer markdown pages
 *
 * Usage: node scripts/offline-complete.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

const SNAPSHOT_ID = "2026-08-03-manual";
const a = JSON.parse(readFileSync("data/applicants.json", "utf8"));
const p = JSON.parse(readFileSync("data/projects.json", "utf8"));

const stats = {
  gh_filled: 0,
  desc_filled: 0,
  cat_filled: 0,
  owner_hint: 0,
};

function extractGithubUsername(text) {
  if (!text) return null;
  const patterns = [
    /GitHub\s*I[Dd]\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /Github\s*id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /GitHub\s*ID\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /github\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})(?!\s*[:/])/i,
    /我的\s*GitHub\s*[:：]?\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /GitHub\s*(?:账号|帐户|用户名)\s*[:：]?\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /id\s*[:：]\s*@?([A-Za-z0-9][A-Za-z0-9-]{0,38})/i,
    /https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/?(?:\s|$|[),.，。])/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const id = m[1];
    if (["http", "https", "www", "github", "com"].includes(id.toLowerCase()))
      continue;
    return id;
  }
  return null;
}

function categorize(name, description) {
  const s = `${name || ""} ${description || ""}`.toLowerCase();
  const rules = [
    [/skill|skills\b|skillpack|slash.?command/, "skills", "source_keyword"],
    [/memory|context.?engine|mem0|rag\b|vector.?store|knowledge.?base/, "memory-context", "source_keyword"],
    [/orchestr|multi.?agent|swarm|fleet|crew|squad|hive|team.?agent/, "agent-orchestration", "source_keyword"],
    [/coding.?agent|code.?agent|cli.?agent|terminal.?agent|copilot|codex|claude.?code|opencode|qwen.?code/, "coding-agent", "source_keyword"],
    [/harness|agent.?loop|agent.?runtime|agent.?framework|agent.?os\b/, "agent-harness", "source_keyword"],
    [/desktop|workbench|workspace|ide\b|obsidian|canvas|tui\b/, "agent-workspace", "source_keyword"],
    [/client|chat.?ui|webui|frontend|app\b/, "agent-client", "source_keyword"],
    [/eval|benchmark|bench|arena|judge|metric/, "research-evaluation", "source_keyword"],
    [/research|paper|arxiv|sci\b|science/, "research-tools", "source_keyword"],
    [/sandbox|security|permission|policy|govern|scan|vulnerab/, "security-governance", "source_keyword"],
    [/infra|deploy|k8s|kubernetes|docker|observab|otel|profiler/, "infrastructure", "source_keyword"],
    [/automat|workflow|pipeline|ci\b|cd\b|mcp\b/, "tooling-automation", "source_keyword"],
    [/design|draw|image|video|midi|music|creative|art\b/, "creative-tools", "source_keyword"],
    [/educat|course|tutorial|learn|teach/, "education", "source_keyword"],
    [/dev.?tool|sdk\b|library|plugin|extension/, "developer-tools", "source_keyword"],
  ];
  for (const [re, cat, conf] of rules) {
    if (re.test(s)) return { category: cat, category_confidence: conf };
  }
  return null;
}

for (const d of a.applicants) {
  // --- github username from submissions ---
  if (!d.github_username) {
    const texts = [
      ...(d.submissions || []).map((s) => s.text || ""),
      d.bio || "",
      d.background || "",
      ...(d.notes || []),
    ].join("\n");
    const id = extractGithubUsername(texts);
    if (id) {
      d.github_username = id;
      d.github_profile_url = `https://github.com/${id}`;
      d.source = d.source || {};
      d.source.identity_status = "github_mapped";
      stats.gh_filled++;
      d.notes = d.notes || [];
      if (!d.notes.some((n) => /github_username filled offline/i.test(n))) {
        d.notes.push(
          "github_username filled offline from explicit reply/profile text patterns."
        );
      }
    }
  }

  // --- projects ---
  for (const pr of d.representative_projects || []) {
    // description
    if (
      !pr.description &&
      pr.github_metrics?.status === "ok" &&
      pr.github_metrics.description
    ) {
      pr.description = pr.github_metrics.description;
      stats.desc_filled++;
    }
    // category
    if (!pr.category || pr.category === "unclassified") {
      const c = categorize(pr.name, pr.description);
      if (c) {
        pr.category = c.category;
        pr.category_confidence = c.category_confidence;
        stats.cat_filled++;
      } else {
        pr.category = pr.category || "unclassified";
        pr.category_confidence = pr.category_confidence || "unclassified";
      }
    }
    // owner hint (not identity)
    if (
      pr.github_metrics?.status === "ok" &&
      pr.github_metrics.owner_login &&
      !pr.repo_owner_hint
    ) {
      pr.repo_owner_hint = pr.github_metrics.owner_login;
      stats.owner_hint++;
    }
  }
}

// rebuild projects index
const projList = [];
for (const d of a.applicants) {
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
      repo_owner_hint: pr.repo_owner_hint || null,
    });
  }
}

a.dataset = a.dataset || {};
a.dataset.normalized_counts = {
  ...(a.dataset.normalized_counts || {}),
  developers: a.applicants.length,
  project_records: projList.length,
  with_github_username: a.applicants.filter((d) => d.github_username).length,
  with_projects: a.applicants.filter(
    (d) => (d.representative_projects || []).length > 0
  ).length,
  offline_complete: stats,
};
a.dataset.offline_completed_at = new Date().toISOString();

p.projects = projList;
p.dataset = p.dataset || {};
p.dataset.normalized_counts = {
  ...(p.dataset.normalized_counts || {}),
  project_records: projList.length,
};
p.dataset.offline_completed_at = a.dataset.offline_completed_at;

writeFileSync("data/applicants.json", JSON.stringify(a, null, 2) + "\n");
writeFileSync("data/projects.json", JSON.stringify(p, null, 2) + "\n");

// regenerate developer pages
mkdirSync("developers", { recursive: true });
const indexRows = [];
for (const d of a.applicants) {
  const filename = `x-${d.x_username}.md`;
  const display = d.name || `@${d.x_username}`;
  const gh = d.github_username
    ? `[${d.github_username}](https://github.com/${d.github_username})`
    : "Not confirmed in source";
  const projects = d.representative_projects || [];
  const projTable =
    projects.length === 0
      ? "_No representative repository linked in archive._\n"
      : [
          "| Project | Stars | Created | Last push | Language | Category | Description |",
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
            const cat = pr.category || "unclassified";
            const desc = (pr.description || m?.description || "")
              .replace(/\|/g, "\\|")
              .replace(/\n/g, " ")
              .slice(0, 140);
            return `| [${pr.name}](${pr.github_url}) | ${stars} | ${created} | ${pushed} | ${lang} | ${cat} | ${desc} |`;
          }),
        ].join("\n") + "\n";

  const notes =
    (d.notes || []).map((n) => `- ${n}`).join("\n") ||
    "- Source-attributed record; not an endorsement.";

  writeFileSync(
    join("developers", filename),
    `# ${display}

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
`
  );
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

${a.applicants.length} developer profiles (snapshot \`${SNAPSHOT_ID}\`, offline-completed).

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

// category histogram
const hist = {};
for (const pr of projList) {
  hist[pr.category] = (hist[pr.category] || 0) + 1;
}

console.log(
  JSON.stringify(
    {
      stats,
      developers: a.applicants.length,
      projects: projList.length,
      with_github_username: a.applicants.filter((d) => d.github_username)
        .length,
      category_histogram: hist,
    },
    null,
    2
  )
);
