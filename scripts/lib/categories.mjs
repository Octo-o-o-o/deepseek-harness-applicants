/**
 * Shared conservative category rules for the archive.
 *
 * Rules are applied only to rows that are still `unclassified`, in the
 * order below. Keywords are deliberately narrow: they must reflect the
 * project's own description / README / topics, never the applicant's
 * identity or repository owner.
 */

export const CATEGORY_RULES = [
  [/skill|skills\b|skillpack|slash.?command/, "skills"],
  [
    /memory|context.?engine|mem0|rag\b|vector.?store|knowledge.?base/,
    "memory-context",
  ],
  [
    /orchestr|multi.?agent|swarm|fleet|crew|squad|hive|team.?agent/,
    "agent-orchestration",
  ],
  [
    /coding.?agent|code.?agent|cli.?agent|terminal.?agent|copilot|codex|claude.?code|opencode|qwen.?code/,
    "coding-agent",
  ],
  [
    /harness|agent.?loop|agent.?runtime|agent.?framework|agent.?os\b/,
    "agent-harness",
  ],
  [
    /desktop|workbench|workspace|ide\b|obsidian|canvas|tui\b/,
    "agent-workspace",
  ],
  [/eval|benchmark|bench|arena|judge|metric/, "research-evaluation"],
  [/research|paper|arxiv|sci\b|science/, "research-tools"],
  [
    /infra|deploy|k8s|kubernetes|docker|observab|otel|profiler|inference/,
    "infrastructure",
  ],
  [/automat|workflow|pipeline|ci\b|mcp\b/, "tooling-automation"],
  [
    /dev.?tool|sdk\b|library|plugin|extension|devkit|compiler|decompiler|code.?review|state.?machine|\bport(ed|ing)?\b/,
    "developer-tools",
  ],
  [
    /sandbox|security|permission|policy|govern|scan|vulnerab|password|vault\b/,
    "security-governance",
  ],
  [/外贸|trade\b|erp\b|管理平台/, "domain-application"],
  [
    /design|draw|image|video|midi|music|creative|\bart\b|game|游戏/,
    "creative-tools",
  ],
  [/educat|course|tutorial|learn|teach/, "education"],
  [
    /client|chat.?ui|chatbot|chat.?bot|webui|web.?ui|frontend\s+(?:app|ui|web)/,
    "agent-client",
  ],
];

export function categorizeCategory(text) {
  const s = (text || "").toLowerCase();
  for (const [re, cat] of CATEGORY_RULES) {
    if (re.test(s)) return cat;
  }
  return null;
}
