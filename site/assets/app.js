/* ============================================================
   Harness Index · DeepSeek Harness 内测报名档案
   纯静态 SPA：hash 路由 + site/data/*.json 快照数据
   ============================================================ */
"use strict";

/* ---------- 展示用档案更新日期（数据再更新时同步修改） ---------- */
const DISPLAY_UPDATED_AT = "2026-08-04 23:50";
const DISPLAY_UPDATED_TZ = "北京时间";

/* ---------- 元数据 ---------- */
const CATS = {
  "agent-harness":      { zh: "智能体框架",   desc: "Agent 运行时、脚手架与框架" },
  "coding-agent":       { zh: "编程智能体",   desc: "会写代码、改代码的 Agent" },
  "agent-orchestration":{ zh: "智能体编排",   desc: "多智能体协作与任务编排" },
  "memory-context":     { zh: "记忆与上下文", desc: "记忆、上下文与知识管理" },
  "agent-workspace":    { zh: "智能体工作台", desc: "Agent 的工作区与执行环境" },
  "agent-client":       { zh: "智能体客户端", desc: "面向用户的 Agent 客户端与入口" },
  "skills":             { zh: "技能包",       desc: "Skills / 插件 / 提示词资产" },
  "tooling-automation": { zh: "工具与自动化", desc: "开发流程工具与自动化" },
  "infrastructure":     { zh: "基础设施",     desc: "推理、训练与平台基础设施" },
  "developer-tools":    { zh: "开发者工具",   desc: "编辑器、CLI 与效率工具" },
  "creative-tools":     { zh: "创意工具",     desc: "内容生成与创意生产" },
  "security-governance":{ zh: "安全与治理",   desc: "安全、审计与合规治理" },
  "research-evaluation":{ zh: "研究与评测",   desc: "基准、评测与学术研究" },
  "research-tools":     { zh: "研究工具",     desc: "科研工作流与实验工具" },
  "education":          { zh: "教育",         desc: "教学与学习资源" },
  "domain-application": { zh: "领域应用",     desc: "垂直领域应用" },
  "other":              { zh: "其他",         desc: "不便归入以上赛道" },
  "unclassified":       { zh: "未分类",       desc: "保守策略下暂不归类" },
};

const INTENT_LABELS = {
  strong_application: "强报名", application: "报名", interest_only: "仅兴趣",
  profile_only: "仅主页", unknown: "未知", bot: "机器人", noise_or_comment: "灌水/评论",
};
const IDENTITY_LABELS = { explicit: "显式确认", mapped: "来源映射", unconfirmed: "未确认", bot: "机器人" };
const ROLE_LABELS = {
  likely_owner: "疑似所有者", org_repo: "组织仓库", org_repo_submitter: "组织成员提交",
  non_owner_link: "非所有者链接", fork: "Fork", self_reported_contributor: "自述贡献者", unknown: "未知",
};
const REL_LABELS = { high: "高相关", medium: "中相关", unclear: "不明确", low_weak_tie: "弱关联" };

const LANG_COLORS = {
  Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", Rust: "#dea584",
  Go: "#00ADD8", "C++": "#f34b7d", C: "#9599a3", "C#": "#178600", Java: "#b07219",
  Swift: "#F05138", Kotlin: "#A97BFF", Dart: "#00B4AB", Ruby: "#701516",
  Shell: "#89e051", HTML: "#e34c26", Vue: "#41b883", Elixir: "#6e4a7e",
  Julia: "#a270ba", Haskell: "#5e5086", Scala: "#c22d40", Zig: "#ec915c",
  PowerShell: "#7b8fa3", Assembly: "#a58f5a", Solidity: "#AA6746", Cuda: "#3A4E3A",
  PDDL: "#6a7fdb", Dockerfile: "#384d54",
};

const TIER_META = [
  ["S_10k", "S", "10,000+", "#e3b341"],
  ["A_1k",  "A", "1,000 – 10k", "#9db6cf"],
  ["B_100", "B", "100 – 1k", "#7d94b0"],
  ["C_1",   "C", "1 – 100", "#5d7189"],
  ["Z_0",   "Z", "0", "#42506a"],
];

const GAP_META = [
  ["missing_explicit_github_id_with_project", "有代表项目、但来源未显式给出 GitHub 身份"],
  ["no_project", "报名记录中没有可挂接的代表项目"],
  ["github_404", "抓取时点返回 404 的仓库"],
  ["empty_description", "描述为空的仓库"],
  ["unclassified", "保守策略下仍未分类的项目"],
  ["no_homepage", "未解析到项目主页（GitHub homepage / README）"],
];

/* ---------- 工具 ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* ---------- 轻量 Markdown 渲染（无依赖、安全） ---------- */
const MD_SAFE_URL = /^(https?:|mailto:|#|\/)/i;
const MD_IMG_URL = /\.(?:png|jpe?g|gif|webp|svg)(?:\?[^\s<]*)?$/i;
const MD_ATTACH_URL = /^https?:\/\/github\.com\/user-attachments\/[^\s<]+$/i;
const MD_HTML = { imgs: [], links: [], ctx: null };
const MD_ALERTS = {
  "[!NOTE]": "📌 提示",
  "[!TIP]": "💡 建议",
  "[!IMPORTANT]": "❗ 重要",
  "[!WARNING]": "⚠️ 警告",
  "[!CAUTION]": "⚠️ 注意",
};

/** 把 README 中的相对路径解析为 GitHub raw/blob 绝对链接。 */
function mdResolve(u, kind) {
  const ctx = MD_HTML.ctx || {};
  if (!u || MD_SAFE_URL.test(u)) return u;
  if (/^data:/i.test(u)) return null;
  const m = ctx.repoUrl ? String(ctx.repoUrl).match(/github\.com\/([^/]+)\/([^/?#]+)/i) : null;
  if (!m) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, "");
  const branch = ctx.defaultBranch || "main";
  const segs = [];
  for (const seg of String(u).replace(/^\.\//, "").split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") segs.pop();
    else segs.push(seg);
  }
  if (!segs.length) return null;
  const path = segs.join("/");
  return kind === "img"
    ? "https://raw.githubusercontent.com/" + owner + "/" + repo + "/" + branch + "/" + path
    : "https://github.com/" + owner + "/" + repo + "/blob/" + branch + "/" + path;
}

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2F;/gi, "/");
}

/** 把 README 中常见的 HTML 子集转为 Markdown 占位/标记，其余标签剥除。 */
function safeHtml(s) {
  let t = String(s == null ? "" : s);
  const pres = [];
  t = t.replace(/<pre>[\s\S]*?<\/pre>/gi, m => {
    pres.push(
      m.replace(/<\/?pre[^>]*>/gi, "").replace(/<\/?code[^>]*>/gi, "")
    );
    return "\u0000P" + (pres.length - 1) + "\u0000";
  });
  t = t.replace(/<img\b[^>]*>/gi, m => {
    const src = (m.match(/src=["']([^"']+)["']/i) || [])[1] || "";
    const alt = (m.match(/alt=["']([^"']*)["']/i) || [])[1] || "";
    const url = decodeEntities(src);
    const resolved = mdResolve(url, "img");
    if (resolved) {
      const i = MD_HTML.imgs.length;
      MD_HTML.imgs.push(
        '<img src="' + esc(resolved) + '" alt="' + esc(alt) + '" loading="lazy">'
      );
      return "\u0000I" + i + "\u0000";
    }
    return alt ? "[" + esc(alt) + " ↗]" : "";
  });
  t = t.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (m, href, inner) => {
    const url = mdResolve(decodeEntities(href), "link");
    if (url) {
      const i = MD_HTML.links.length;
      MD_HTML.links.push(
        '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + inner + "</a>"
      );
      return "\u0000A" + i + "\u0000";
    }
    return inner;
  });
  t = t.replace(/<br\s*\/?>/gi, "\n");
  t = t.replace(/<code>([\s\S]*?)<\/code>/gi, (m, c) => "`" + c + "`");
  t = t.replace(/<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**");
  t = t.replace(/<(?:em|i)>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*");
  t = t.replace(/<(?:del|s)>([\s\S]*?)<\/(?:del|s)>/gi, "~~$1~~");
  t = t.replace(/<\/(?:p|div|li|tr|h[1-6]|blockquote|details|summary)>/gi, "\n");
  t = t.replace(/<[^>]+>/g, "");
  t = t.replace(/\u0000P(\d+)\u0000/g, (m, i) => "```\n" + pres[+i] + "\n```");
  return t;
}

function mdInline(s) {
  let t = esc(s);
  const codeSpans = [];
  t = t.replace(/`([^`\n]+)`/g, (m, c) => {
    codeSpans.push(c);
    return "\u0000C" + (codeSpans.length - 1) + "\u0000";
  });
  t = t
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, alt, url) => {
      const resolved = mdResolve(url, "img");
      return resolved
        ? '<img src="' + esc(resolved) + '" alt="' + esc(alt) + '" loading="lazy">'
        : alt || url;
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, txt, url) => {
      const resolved = mdResolve(url, "link");
      return resolved
        ? '<a href="' + esc(resolved) + '" target="_blank" rel="noopener">' + txt + "</a>"
        : txt;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>")
    .replace(/(^|[^\w"'>])(https?:\/\/[^\s<]+)/g, (m, pre, rawUrl) => {
      const url = rawUrl.replace(/[),.;:!?]+$/, "");
      if (MD_IMG_URL.test(url) || MD_ATTACH_URL.test(url)) {
        return pre + '<img src="' + esc(url) + '" alt="" loading="lazy">';
      }
      return pre + '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + url + "</a>";
    });
  t = t.replace(/\u0000C(\d+)\u0000/g, (m, i) => "<code>" + codeSpans[+i] + "</code>");
  t = t.replace(/\u0000I(\d+)\u0000/g, (m, i) => MD_HTML.imgs[+i] || "");
  t = t.replace(/\u0000A(\d+)\u0000/g, (m, i) => MD_HTML.links[+i] || "");
  return t;
}

function mdRender(src, ctx) {
  MD_HTML.imgs = [];
  MD_HTML.links = [];
  MD_HTML.ctx = ctx || null;
  let text = String(src == null ? "" : src).replace(/\r\n/g, "\n");
  const fences = [];
  text = text.replace(/```[\s\S]*?```/g, m => {
    fences.push(m);
    return "\u0000F" + (fences.length - 1) + "\u0000";
  });
  text = safeHtml(text);
  text = text.replace(/\u0000F(\d+)\u0000/g, (m, i) => fences[+i]);
  const lines = text.split("\n");
  const out = [];
  let list = null;
  const flushList = () => {
    if (list) {
      out.push("<" + list.type + ">" + list.items.map(x => "<li>" + mdInline(x) + "</li>").join("") + "</" + list.type + ">");
      list = null;
    }
  };
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      flushList();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
      continue;
    }
    if (/^#{1,4}\s+/.test(l)) {
      flushList();
      const level = l.match(/^#{1,4}/)[0].length;
      out.push("<h" + level + ">" + mdInline(l.replace(/^#{1,4}\s*/, "")) + "</h" + level + ">");
      i++;
      continue;
    }
    if (/^>\s?/.test(l)) {
      flushList();
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      const rendered = buf.map(x => mdInline(x));
      if (rendered[0] && MD_ALERTS[rendered[0].replace(/<[^>]+>/g, "").trim()]) {
        const key = rendered[0].replace(/<[^>]+>/g, "").trim();
        rendered[0] = "<strong>" + MD_ALERTS[key] + "</strong>" + rendered[0].slice(key.length);
      }
      out.push("<blockquote>" + rendered.join("<br>") + "</blockquote>");
      continue;
    }
    if (/^[-*+]\s+/.test(l)) {
      if (!list || list.type !== "ul") { flushList(); list = { type: "ul", items: [] }; }
      list.items.push(l.replace(/^[-*+]\s+/, ""));
      i++;
      continue;
    }
    if (/^\d+[.)]\s+/.test(l)) {
      if (!list || list.type !== "ol") { flushList(); list = { type: "ol", items: [] }; }
      list.items.push(l.replace(/^\d+[.)]\s+/, ""));
      i++;
      continue;
    }
    if (/^\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1])) {
      flushList();
      const head = l.split("|").slice(1, -1).map(x => mdInline(x.trim()));
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) {
        rows.push(lines[i].split("|").slice(1, -1).map(x => mdInline(x.trim())));
        i++;
      }
      out.push(
        "<table><thead><tr>" + head.map(x => "<th>" + x + "</th>").join("") + "</tr></thead><tbody>" +
        rows.map(r => "<tr>" + r.map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") +
        "</tbody></table>"
      );
      continue;
    }
    flushList();
    if (l.trim() === "") { i++; continue; }
    const buf = [l];
    i++;
    while (
      i < lines.length && lines[i].trim() !== "" &&
      !/^#{1,4}\s+/.test(lines[i]) && !/^```/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) && !/^[-*+]\s+/.test(lines[i]) &&
      !/^\d+[.)]\s+/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i++;
    }
    out.push("<p>" + buf.map(x => mdInline(x)).join("<br>") + "</p>");
  }
  flushList();
  return out.join("\n");
}

function fmtNum(n) {
  if (n == null || isNaN(n)) return "—";
  return Number(n).toLocaleString("en-US");
}
function fmtK(n) {
  if (n == null || isNaN(n)) return "—";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toISOString().slice(0, 10);
}
function debounce(fn, ms) {
  let t;
  return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
}
function langColor(lang) { return LANG_COLORS[lang] || "#7d8ea3"; }
function catOf(id) { return CATS[id] || { zh: id || "未分类", desc: "" }; }
function devRoute(x) { return "#/developer/" + encodeURIComponent(x); }
function projRoute(name) {
  const i = name.indexOf("/");
  return "#/project/" + encodeURIComponent(name.slice(0, i)) + "/" + encodeURIComponent(name.slice(i + 1));
}
function starSvg() {
  return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>';
}

/* ---------- 全局状态 ---------- */
const App = {
  stats: null,
  projects: [],
  featured: [],
  developers: [],
  devByX: new Map(),
  projByName: new Map(),
};

/* ---------- 数据加载 ---------- */
async function loadData() {
  const [stats, projects, featured, developers] = await Promise.all([
    fetch("./data/stats.json").then(r => r.json()),
    fetch("./data/projects.json").then(r => r.json()),
    fetch("./data/featured-projects.json").then(r => r.json()),
    fetch("./data/developers.json").then(r => r.json()),
  ]);
  App.stats = stats;
  App.projects = projects.projects || [];
  App.featured = (featured.projects || []).map(p => ({
    name: p.name, url: p.url, stars: p.stars, language: p.language,
    category: p.category, deepseek_native: p.deepseek_native,
    relevance: p.harness_relevance, role: p.project_role,
    description: p.description, homepage: p.homepage,
    created_at: p.created_at, pushed_at: p.pushed_at,
    applicant_x: p.applicant && p.applicant.x,
    applicant_github: p.applicant && p.applicant.github,
  }));
  App.developers = developers.developers || [];
  App.developers.forEach(d => App.devByX.set(d.x, d));
  App.projects.forEach(p => App.projByName.set(p.name, p));
}

/* ---------- 主题 ---------- */
function initTheme() {
  const btn = $("#themeBtn");
  btn.innerHTML =
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></svg>' +
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 13.5A8.5 8.5 0 0 1 10.5 4 7 7 0 1 0 20 13.5z"/></svg>';
  btn.addEventListener("click", () => {
    const root = document.documentElement;
    const cur = root.getAttribute("data-theme");
    const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const effCur = cur || (sysDark ? "dark" : "light");
    const next = effCur === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("dh-theme", next); } catch (e) {}
  });
}

/* ---------- 通用组件 ---------- */
function langHtml(lang) {
  if (!lang) return '<span class="lang"><i class="lang-dot"></i>—</span>';
  return '<span class="lang"><i class="lang-dot" style="background:' + langColor(lang) + '"></i>' + esc(lang) + "</span>";
}

function dsBadge(p) {
  return p.deepseek_native ? '<span class="badge gold">DeepSeek-native</span>' : "";
}

function applicantCell(p) {
  if (!p.applicant_x) return '<span class="t-applicant">—</span>';
  return '<span class="t-applicant"><a href="' + devRoute(p.applicant_x) + '" data-stop>@' + esc(p.applicant_x) + "</a></span>";
}

function tableRow(p, rank) {
  const rc = rank === 1 ? " r1" : rank === 2 ? " r2" : rank === 3 ? " r3" : "";
  return (
    '<tr data-proj="' + esc(p.name) + '">' +
    '<td><span class="rank' + rc + '">' + rank + "</span></td>" +
    '<td class="t-proj"><span class="t-name">' + esc(p.name) + "</span>" +
        (p.description ? '<span class="t-desc">' + mdInline(p.description) + "</span>" : "") +
    "</td>" +
    '<td class="col-num"><span class="t-stars">' + fmtNum(p.stars) + "</span></td>" +
    "<td>" + langHtml(p.language) + "</td>" +
    '<td><span class="cat-tag">' + esc(catOf(p.category).zh) + "</span></td>" +
    "<td>" + applicantCell(p) + "</td>" +
    '<td class="t-date">' + fmtDate(p.created_at) + "</td>" +
    '<td class="t-date">' + fmtDate(p.pushed_at) + "</td>" +
    "</tr>"
  );
}

function bindTableClicks(tbody) {
  tbody.addEventListener("click", e => {
    if (e.target.closest("[data-stop]")) return;
    const tr = e.target.closest("tr[data-proj]");
    if (tr) location.hash = projRoute(tr.getAttribute("data-proj"));
  });
}

function hostLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "site";
  }
}

function projectCard(p) {
  const home = p.homepage
    ? '<a class="link-chip" href="' + esc(p.homepage) + '" target="_blank" rel="noopener" data-stop title="' + esc(p.homepage) + '">🌐 ' + esc(hostLabel(p.homepage)) + "</a>"
    : "";
  const docs = p.docs_url
    ? '<a class="link-chip muted" href="' + esc(p.docs_url) + '" target="_blank" rel="noopener" data-stop title="文档">Docs</a>'
    : "";
  return (
    '<article class="p-card reveal" data-proj="' + esc(p.name) + '" tabindex="0" role="link" aria-label="' + esc(p.name) + '">' +
    '<div class="p-card-top">' +
    '<span class="p-card-name">' + esc(p.name) + "</span>" +
    '<span class="p-card-stars">' + starSvg() + fmtK(p.stars) + "</span>" +
    "</div>" +
    '<p class="p-card-desc">' + mdInline(p.description || "（无描述）") + "</p>" +
    '<div class="p-card-meta">' +
    langHtml(p.language) +
    '<span class="cat-tag">' + esc(catOf(p.category).zh) + "</span>" +
    dsBadge(p) +
    home +
    docs +
    '<span class="spacer"></span>' +
    (p.applicant_x ? "<span>@" + esc(p.applicant_x) + "</span>" : "") +
    "</div>" +
    "</article>"
  );
}

function bindCardClicks(container) {
  container.addEventListener("click", e => {
    const card = e.target.closest("[data-proj]");
    if (card) location.hash = projRoute(card.getAttribute("data-proj"));
  });
  container.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const card = e.target.closest("[data-proj]");
    if (card) location.hash = projRoute(card.getAttribute("data-proj"));
  });
}

function avatarHtml(github, name, x) {
  const letter = esc((name || x || "?").trim().charAt(0).toUpperCase() || "?");
  if (github) {
    return (
      '<span class="dev-avatar">' + letter +
      '<img src="https://github.com/' + encodeURIComponent(github) + '.png?size=128" alt="" loading="lazy" ' +
      'onerror="this.remove()">' +
      "</span>"
    );
  }
  return '<span class="dev-avatar">' + letter + "</span>";
}

function intentBadge(intent) {
  const cls = intent === "strong_application" ? "gold" : intent === "application" ? "blue" : "";
  return '<span class="badge ' + cls + '">' + esc(INTENT_LABELS[intent] || intent || "未知") + "</span>";
}
function identityBadge(idc) {
  const cls = idc === "explicit" ? "green" : idc === "mapped" ? "blue" : "";
  return '<span class="badge ' + cls + '">' + esc(IDENTITY_LABELS[idc] || idc || "未知") + "</span>";
}

function devCard(d) {
  const top = (d.projects || []).slice().sort((a, b) => (b.stars || 0) - (a.stars || 0))[0];
  return (
    '<article class="dev-card reveal" data-dev="' + esc(d.x) + '" tabindex="0">' +
    avatarHtml(d.github, d.name, d.x) +
    '<div class="dev-body">' +
    '<div class="dev-names"><span class="dev-name">' + esc(d.name || d.x) + "</span>" +
    '<span class="dev-x">@' + esc(d.x) + "</span></div>" +
    (d.github
      ? '<div class="dev-gh">gh: ' + esc(d.github) + "</div>"
      : '<div class="dev-gh" style="color:var(--faint)">GitHub 未确认</div>') +
    '<div class="dev-badges">' + intentBadge(d.intent) + identityBadge(d.identity_confidence) + "</div>" +
    (d.excerpt ? '<p class="dev-excerpt">' + mdInline(d.excerpt) + "</p>" : "") +
    '<div class="dev-foot">' +
    (d.project_count || 0) + " 个代表项目" +
    (top ? " · 最高 " + fmtK(top.stars) + "★" : "") +
    "</div>" +
    "</div>" +
    "</article>"
  );
}

function bindDevClicks(container) {
  container.addEventListener("click", e => {
    const card = e.target.closest("[data-dev]");
    if (card) location.hash = devRoute(card.getAttribute("data-dev"));
  });
  container.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const card = e.target.closest("[data-dev]");
    if (card) location.hash = devRoute(card.getAttribute("data-dev"));
  });
}

function pagerHtml(page, pages, total, perPage) {
  if (pages <= 1) return '<span class="pager-info mono">共 ' + fmtNum(total) + " 条</span>";
  let btns = "";
  const win = [];
  const push = v => { if (!win.includes(v) && v >= 1 && v <= pages) win.push(v); };
  push(1); push(pages);
  for (let d = -2; d <= 2; d++) push(page + d);
  win.sort((a, b) => a - b);
  let prev = 0;
  for (const v of win) {
    if (v - prev > 1) btns += '<span class="pager-info">…</span>';
    btns += '<button type="button" data-page="' + v + '"' + (v === page ? ' class="on"' : "") + ">" + v + "</button>";
    prev = v;
  }
  return (
    '<button type="button" data-page="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">←</button>" +
    btns +
    '<button type="button" data-page="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + ">→</button>" +
    '<span class="pager-info mono">共 ' + fmtNum(total) + " 条</span>"
  );
}

function bindPager(el, onGo) {
  el.addEventListener("click", e => {
    const b = e.target.closest("button[data-page]");
    if (!b || b.disabled) return;
    onGo(parseInt(b.getAttribute("data-page"), 10));
  });
}

function sortProjects(list, sort) {
  const arr = list.slice();
  if (sort === "pushed") arr.sort((a, b) => String(b.pushed_at || "").localeCompare(String(a.pushed_at || "")));
  else if (sort === "created") arr.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  else if (sort === "name") arr.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  else arr.sort((a, b) => (b.stars || 0) - (a.stars || 0));
  return arr;
}

function catChipsHtml(active) {
  const stats = App.stats.category_stats || {};
  const ids = Object.keys(stats).sort((a, b) => stats[b].count - stats[a].count);
  let out = '<button type="button" class="chip' + (!active ? " on" : "") + '" data-cat="">全部</button>';
  for (const id of ids) {
    out += '<button type="button" class="chip' + (active === id ? " on" : "") + '" data-cat="' + esc(id) + '">' +
      esc(catOf(id).zh) + '<span class="chip-n">' + stats[id].count + "</span></button>";
  }
  return out;
}

function bindChips(el, onPick) {
  el.addEventListener("click", e => {
    const c = e.target.closest(".chip");
    if (c) onPick(c.getAttribute("data-cat") || "");
  });
}

/* ---------- 滚动出现动画 ---------- */
let revealObserver = null;
function observeReveals() {
  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach(el => el.classList.add("in"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: 0.06 });
  }
  $$(".reveal:not(.in)").forEach(el => revealObserver.observe(el));
}

/* ---------- 填充时间戳 ---------- */
function fillTimestamps() {
  $$("[data-updated-at]").forEach(el => { el.textContent = DISPLAY_UPDATED_AT; });
  $$("[data-updated-tz]").forEach(el => { el.textContent = DISPLAY_UPDATED_TZ; });
}

/* ============================================================
   视图：总览
   ============================================================ */
function renderHome() {
  const t = App.stats.totals;

  // KPI
  const kpis = [
    [fmtNum(t.developers), "报名者"],
    [fmtNum(t.unique_repos), "去重仓库"],
    [fmtK(t.stars_sum), "Stars 合计", fmtNum(t.stars_sum)],
    [fmtNum(t.with_github_username), "显式 GitHub 身份"],
    [fmtNum(t.with_homepage), "解析到主页"],
    [fmtNum(t.deepseek_native), "DeepSeek-native 项目"],
  ];
  $("#kpiRow").innerHTML = kpis.map(k =>
    '<div class="kpi"><div class="kpi-num">' + k[0] + (k[3] ? "<small>" + k[3] + "</small>" : "") +
    '</div><div class="kpi-label">' + k[1] + "</div></div>"
  ).join("");

  // Top 10
  const top10 = sortProjects(App.projects, "stars").slice(0, 10);
  $("#homeTopTable").innerHTML =
    '<table class="data-table lb-table"><thead><tr>' +
    '<th class="col-rank">#</th><th>项目</th><th class="col-num">Stars</th><th>语言</th><th>赛道</th><th>报名者</th><th class="col-date">更新</th>' +
    "</tr></thead><tbody>" +
    top10.map((p, i) => {
      const rc = i === 0 ? " r1" : i === 1 ? " r2" : i === 2 ? " r3" : "";
      return '<tr data-proj="' + esc(p.name) + '">' +
        '<td><span class="rank' + rc + '">' + (i + 1) + "</span></td>" +
        '<td class="t-proj"><span class="t-name">' + esc(p.name) + "</span>" +
        (p.description ? '<span class="t-desc">' + mdInline(p.description) + "</span>" : "") + "</td>" +
        '<td class="col-num"><span class="t-stars">' + fmtNum(p.stars) + "</span></td>" +
        "<td>" + langHtml(p.language) + "</td>" +
        '<td><span class="cat-tag">' + esc(catOf(p.category).zh) + "</span></td>" +
        "<td>" + applicantCell(p) + "</td>" +
        '<td class="t-date">' + fmtDate(p.pushed_at) + "</td></tr>";
    }).join("") +
    "</tbody></table>";
  bindTableClicks($("#homeTopTable"));

  // 赛道卡片
  const cs = App.stats.category_stats || {};
  const maxCount = Math.max(...Object.values(cs).map(c => c.count));
  $("#homeCatGrid").innerHTML = Object.keys(cs)
    .sort((a, b) => cs[b].count - cs[a].count)
    .map(id =>
      '<div class="cat-card reveal" data-cat-link="' + esc(id) + '" tabindex="0">' +
      '<div class="cat-card-name">' + esc(catOf(id).zh) + "</div>" +
      '<div class="cat-card-en">' + esc(id) + "</div>" +
      '<div class="cat-card-nums"><span class="cat-card-count">' + cs[id].count + "</span>" +
      '<span class="cat-card-stars">' + starSvg().replace('viewBox', 'width="11" height="11" viewBox') + " " + fmtK(cs[id].stars) + "</span></div>" +
      '<div class="cat-card-bar"><i style="width:' + Math.max(3, Math.round(cs[id].count / maxCount * 100)) + '%"></i></div>' +
      "</div>"
    ).join("");
  const catGrid = $("#homeCatGrid");
  catGrid.addEventListener("click", e => {
    const c = e.target.closest("[data-cat-link]");
    if (c) location.hash = "#/leaderboard?cat=" + encodeURIComponent(c.getAttribute("data-cat-link"));
  });
  catGrid.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const c = e.target.closest("[data-cat-link]");
    if (c) location.hash = "#/leaderboard?cat=" + encodeURIComponent(c.getAttribute("data-cat-link"));
  });

  // 精选
  const feat = App.featured.slice().sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 8);
  $("#featuredGrid").innerHTML = feat.map(projectCard).join("");
  bindCardClicks($("#featuredGrid"));

  // 语言 bars
  const ls = App.stats.language_stats || {};
  const langTop = Object.keys(ls).filter(k => k !== "(none)").sort((a, b) => ls[b] - ls[a]).slice(0, 10);
  const langMax = langTop.length ? ls[langTop[0]] : 1;
  $("#langBars").innerHTML = langTop.map(l =>
    '<div class="bar-row"><span class="bar-label"><i class="lang-dot" style="background:' + langColor(l) + '"></i>' + esc(l) + "</span>" +
    '<span class="bar-track"><i class="bar-fill" data-w="' + Math.round(ls[l] / langMax * 100) + '"></i></span>' +
    '<span class="bar-val">' + ls[l] + "</span></div>"
  ).join("");

  // Stars 分层
  const tiers = App.stats.star_tiers || {};
  const tierTotal = Object.values(tiers).reduce((a, b) => a + b, 0) || 1;
  $("#tierStrip").innerHTML = TIER_META.map(([key, , , color]) =>
    '<i class="tier-seg" style="flex-grow:' + (tiers[key] || 0) + ";background:" + color + '" title="' + key + ": " + (tiers[key] || 0) + '"></i>'
  ).join("");
  $("#tierLegend").innerHTML = TIER_META.map(([key, label, range, color]) =>
    '<div class="tier-item"><i class="lang-dot" style="background:' + color + '"></i>' +
    "<b>" + label + "</b> <small>" + range + " ★</small>" +
    '<span class="mono">' + fmtNum(tiers[key] || 0) + " 个 · " + Math.round((tiers[key] || 0) / tierTotal * 100) + "%</span></div>"
  ).join("");

  // 赛道 bars
  const catIds = Object.keys(cs).sort((a, b) => cs[b].count - cs[a].count);
  $("#catBars").innerHTML = catIds.map(id =>
    '<div class="bar-row"><span class="bar-label">' + esc(catOf(id).zh) + "</span>" +
    '<span class="bar-track"><i class="bar-fill" data-w="' + Math.max(2, Math.round(cs[id].count / maxCount * 100)) + '"></i></span>' +
    '<span class="bar-val">' + cs[id].count + " · " + fmtK(cs[id].stars) + "★</span></div>"
  ).join("");

  // 缺口
  const gaps = App.stats.residual_gaps || {};
  $("#gapList").innerHTML = GAP_META.map(([key, label]) =>
    '<div class="gap-card reveal"><div class="gap-num">' + fmtNum(gaps[key] == null ? 0 : gaps[key]) + "</div>" +
    '<div class="gap-label">' + esc(label) + "</div></div>"
  ).join("");

  // bar 动画
  requestAnimationFrame(() => {
    $$(".bar-fill").forEach(el => { el.style.width = el.getAttribute("data-w") + "%"; });
  });
}

/* ============================================================
   视图：排行榜
   ============================================================ */
const LB_PAGE = 50;
const lbState = { cat: "", sort: "stars", ds: false, page: 1 };

function lbFiltered() {
  let list = App.projects;
  if (lbState.cat) list = list.filter(p => p.category === lbState.cat);
  if (lbState.ds) list = list.filter(p => p.deepseek_native);
  return sortProjects(list, lbState.sort);
}

function renderLeaderboardBody() {
  const list = lbFiltered();
  const pages = Math.max(1, Math.ceil(list.length / LB_PAGE));
  lbState.page = Math.min(Math.max(1, lbState.page), pages);
  const slice = list.slice((lbState.page - 1) * LB_PAGE, lbState.page * LB_PAGE);
  const offset = (lbState.page - 1) * LB_PAGE;
  $("#lbBody").innerHTML = slice.length
    ? slice.map((p, i) => tableRow(p, offset + i + 1)).join("")
    : '<tr><td colspan="8" style="text-align:center;color:var(--faint);padding:40px">没有符合条件的项目</td></tr>';
  const catLabel = lbState.cat ? " · 赛道「" + catOf(lbState.cat).zh + "」" : "";
  $("#lbMeta").textContent = fmtNum(list.length) + " 个项目" + catLabel;
  $("#lbPager").innerHTML = pagerHtml(lbState.page, pages, list.length, LB_PAGE);
}

function lbSyncHash() {
  const q = new URLSearchParams();
  if (lbState.cat) q.set("cat", lbState.cat);
  if (lbState.sort !== "stars") q.set("sort", lbState.sort);
  if (lbState.ds) q.set("ds", "1");
  if (lbState.page > 1) q.set("page", String(lbState.page));
  const s = q.toString();
  history.replaceState(null, "", "#/leaderboard" + (s ? "?" + s : ""));
}

function renderLeaderboard(query) {
  lbState.cat = query.cat || "";
  lbState.sort = ["stars", "pushed", "created"].includes(query.sort) ? query.sort : "stars";
  lbState.ds = query.ds === "1";
  lbState.page = parseInt(query.page || "1", 10) || 1;

  // 排序分段控件
  const sorts = [["stars", "按 Stars"], ["pushed", "最近更新"], ["created", "上线时间"]];
  $("#lbSortSeg").innerHTML = sorts.map(([v, label]) =>
    '<button type="button" data-sort="' + v + '"' + (lbState.sort === v ? ' class="on"' : "") + ">" + label + "</button>"
  ).join("");
  $("#lbSortSeg").onclick = e => {
    const b = e.target.closest("button[data-sort]");
    if (!b) return;
    lbState.sort = b.getAttribute("data-sort");
    lbState.page = 1;
    $$("#lbSortSeg button").forEach(x => x.classList.toggle("on", x === b));
    lbSyncHash(); renderLeaderboardBody();
  };

  $("#lbDeepseek").checked = lbState.ds;
  $("#lbDeepseek").onchange = e => {
    lbState.ds = e.target.checked; lbState.page = 1;
    lbSyncHash(); renderLeaderboardBody();
  };

  $("#lbCatChips").innerHTML = catChipsHtml(lbState.cat);
  bindChips($("#lbCatChips"), cat => {
    lbState.cat = cat; lbState.page = 1;
    $$("#lbCatChips .chip").forEach(c => c.classList.toggle("on", (c.getAttribute("data-cat") || "") === cat));
    lbSyncHash(); renderLeaderboardBody();
  });

  bindTableClicks($("#lbTableWrap"));
  bindPager($("#lbPager"), p => { lbState.page = p; lbSyncHash(); renderLeaderboardBody(); });
  renderLeaderboardBody();
}

/* ============================================================
   视图：赛道索引
   ============================================================ */
function renderCategories() {
  const cs = App.stats.category_stats || {};
  const ids = Object.keys(cs).sort((a, b) => cs[b].count - cs[a].count);
  $("#catIndex").innerHTML = ids.map((id, i) =>
    '<div class="cat-row" data-cat-link="' + esc(id) + '" tabindex="0">' +
    '<span class="cat-row-idx">' + String(i + 1).padStart(2, "0") + "</span>" +
    '<div class="cat-row-main"><div class="cat-card-name">' + esc(catOf(id).zh) + "</div>" +
    '<div class="cat-card-en">' + esc(id) + "</div></div>" +
    '<div class="cat-row-desc">' + esc(catOf(id).desc) + "</div>" +
    '<div class="cat-row-count">' + cs[id].count + "<small>项目</small></div>" +
    '<div class="cat-row-stars">' + fmtNum(cs[id].stars) + "<small>Stars 合计</small></div>" +
    "</div>"
  ).join("");
  const go = id => { location.hash = "#/leaderboard?cat=" + encodeURIComponent(id); };
  const el = $("#catIndex");
  el.addEventListener("click", e => {
    const r = e.target.closest("[data-cat-link]");
    if (r) go(r.getAttribute("data-cat-link"));
  });
  el.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const r = e.target.closest("[data-cat-link]");
    if (r) go(r.getAttribute("data-cat-link"));
  });
}

/* ============================================================
   视图：项目目录
   ============================================================ */
const PJ_PAGE = 24;
const pjState = { q: "", cat: "", lang: "", sort: "stars", ds: false, high: false, home: false, page: 1 };

function pjFiltered() {
  let list = App.projects;
  if (pjState.cat) list = list.filter(p => p.category === pjState.cat);
  if (pjState.lang) {
    list = list.filter(p => pjState.lang === "(none)" ? !p.language : p.language === pjState.lang);
  }
  if (pjState.ds) list = list.filter(p => p.deepseek_native);
  if (pjState.high) list = list.filter(p => p.relevance === "high");
  if (pjState.home) list = list.filter(p => !!p.homepage);
  if (pjState.q) {
    const q = pjState.q.toLowerCase();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.topics || []).some(t => t.toLowerCase().includes(q)) ||
      (p.applicant_x || "").toLowerCase().includes(q) ||
      (p.applicant_github || "").toLowerCase().includes(q) ||
      (p.homepage || "").toLowerCase().includes(q) ||
      (p.docs_url || "").toLowerCase().includes(q)
    );
  }
  return sortProjects(list, pjState.sort);
}

function renderProjectsBody() {
  const list = pjFiltered();
  const pages = Math.max(1, Math.ceil(list.length / PJ_PAGE));
  pjState.page = Math.min(Math.max(1, pjState.page), pages);
  const slice = list.slice((pjState.page - 1) * PJ_PAGE, pjState.page * PJ_PAGE);
  $("#projGrid").innerHTML = slice.length
    ? slice.map(projectCard).join("")
    : '<div class="empty-state" style="grid-column:1/-1">没有符合条件的项目。试试放宽筛选。</div>';
  $("#projMeta").textContent =
    "共 " + fmtNum(App.projects.length) + " 个项目" +
    (list.length === App.projects.length ? "" : " · 筛选后 " + fmtNum(list.length) + " 个") +
    (pjState.q ? " · 搜索「" + pjState.q + "」" : "");
  $("#projPager").innerHTML = pagerHtml(pjState.page, pages, list.length, PJ_PAGE);
  observeReveals();
}

function pjSyncHash() {
  const q = new URLSearchParams();
  if (pjState.q) q.set("q", pjState.q);
  if (pjState.cat) q.set("cat", pjState.cat);
  if (pjState.lang) q.set("lang", pjState.lang);
  if (pjState.sort !== "stars") q.set("sort", pjState.sort);
  if (pjState.ds) q.set("ds", "1");
  if (pjState.high) q.set("high", "1");
  if (pjState.home) q.set("home", "1");
  if (pjState.page > 1) q.set("page", String(pjState.page));
  const s = q.toString();
  history.replaceState(null, "", "#/projects" + (s ? "?" + s : ""));
}

function renderProjects(query) {
  pjState.q = query.q || "";
  pjState.cat = query.cat || "";
  pjState.lang = query.lang || "";
  pjState.sort = ["stars", "pushed", "created", "name"].includes(query.sort) ? query.sort : "stars";
  pjState.ds = query.ds === "1";
  pjState.high = query.high === "1";
  pjState.home = query.home === "1";
  pjState.page = parseInt(query.page || "1", 10) || 1;

  // 语言下拉
  const ls = App.stats.language_stats || {};
  const langIds = Object.keys(ls).sort((a, b) => ls[b] - ls[a]);
  $("#projLang").innerHTML = '<option value="">全部语言</option>' +
    langIds.map(l => '<option value="' + esc(l) + '">' + (l === "(none)" ? "（无语言）" : esc(l)) + " · " + ls[l] + "</option>").join("");
  $("#projLang").value = pjState.lang;

  const search = $("#projSearch");
  search.value = pjState.q;
  search.oninput = debounce(() => {
    pjState.q = search.value.trim(); pjState.page = 1;
    pjSyncHash(); renderProjectsBody();
  }, 220);

  $("#projLang").onchange = e => { pjState.lang = e.target.value; pjState.page = 1; pjSyncHash(); renderProjectsBody(); };
  $("#projSort").value = pjState.sort;
  $("#projSort").onchange = e => { pjState.sort = e.target.value; pjState.page = 1; pjSyncHash(); renderProjectsBody(); };
  $("#projDeepseek").checked = pjState.ds;
  $("#projDeepseek").onchange = e => { pjState.ds = e.target.checked; pjState.page = 1; pjSyncHash(); renderProjectsBody(); };
  $("#projHigh").checked = pjState.high;
  $("#projHigh").onchange = e => { pjState.high = e.target.checked; pjState.page = 1; pjSyncHash(); renderProjectsBody(); };
  const homeEl = $("#projHome");
  if (homeEl) {
    homeEl.checked = pjState.home;
    homeEl.onchange = e => { pjState.home = e.target.checked; pjState.page = 1; pjSyncHash(); renderProjectsBody(); };
  }

  $("#projCatChips").innerHTML = catChipsHtml(pjState.cat);
  bindChips($("#projCatChips"), cat => {
    pjState.cat = cat; pjState.page = 1;
    $$("#projCatChips .chip").forEach(c => c.classList.toggle("on", (c.getAttribute("data-cat") || "") === cat));
    pjSyncHash(); renderProjectsBody();
  });

  bindCardClicks($("#projGrid"));
  bindPager($("#projPager"), p => { pjState.page = p; pjSyncHash(); renderProjectsBody(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  renderProjectsBody();
}

/* ============================================================
   视图：项目详情
   ============================================================ */
function renderProjectDetail(params) {
  const name = decodeURIComponent(params.owner) + "/" + decodeURIComponent(params.repo);
  const p = App.projByName.get(name);
  const box = $("#projectDetail");
  if (!p) {
    box.innerHTML =
      '<button class="detail-back" data-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>返回</button>' +
      '<div class="empty-state">没有找到项目 <b>' + esc(name) + "</b>。它可能不在本次快照中。</div>";
    bindBack(box);
    return;
  }
  const dev = p.applicant_x ? App.devByX.get(p.applicant_x) : null;

  const stats = [
    [fmtNum(p.stars), "Stars"],
    [fmtNum(p.forks), "Forks"],
    [p.language || "—", "主语言"],
    [p.license || "—", "许可证"],
    [fmtDate(p.created_at), "上线时间"],
    [fmtDate(p.pushed_at), "最后更新"],
    [p.latest_release && p.latest_release.tag_name ? esc(p.latest_release.tag_name) : "—", "最新 Release"],
    [p.owner_type === "Organization" ? "组织" : p.owner_type === "User" ? "个人" : "—", "Owner 类型"],
  ];

  const badges = [
    '<span class="badge blue">' + esc(catOf(p.category).zh) + "</span>",
    p.relevance ? '<span class="badge ' + (p.relevance === "high" ? "gold" : p.relevance === "low_weak_tie" ? "red" : "") + '">Harness ' + esc(REL_LABELS[p.relevance] || p.relevance) + "</span>" : "",
    p.role ? '<span class="badge">' + esc(ROLE_LABELS[p.role] || p.role) + "</span>" : "",
    p.deepseek_native ? '<span class="badge gold">DeepSeek-native</span>' : "",
    p.fork ? '<span class="badge red">Fork</span>' : "",
  ].filter(Boolean).join("");

  const langs = (p.languages_top || []).filter(l => l.pct > 0).slice(0, 8);
  const langBar = langs.length
    ? '<div class="detail-sec"><h3>语言构成</h3>' +
      '<div class="langbar">' + langs.map(l => '<i style="flex-grow:' + l.pct + ";background:" + langColor(l.language) + '"></i>').join("") + "</div>" +
      '<div class="langbar-legend">' + langs.map(l =>
        '<span class="lang"><i class="lang-dot" style="background:' + langColor(l.language) + '"></i>' + esc(l.language) +
        ' <span class="pct">' + l.pct + "%</span></span>").join("") + "</div></div>"
    : "";

  const topics = (p.topics || []).length
    ? '<div class="detail-sec"><h3>Topics</h3><div class="topic-cloud">' +
      p.topics.slice(0, 24).map(t => '<span class="topic">' + esc(t) + "</span>").join("") + "</div></div>"
    : "";

  const readme = p.readme_excerpt
    ? '<div class="detail-sec"><h3>README 摘录 <span class="panel-hint">快照截取</span></h3>' +
      '<div class="readme-box md-body">' + mdRender(p.readme_excerpt.slice(0, 4000), { repoUrl: p.url, defaultBranch: p.default_branch }) + "</div></div>"
    : "";

  const applicant = p.applicant_x
    ? '<div class="detail-sec"><h3>报名者</h3>' +
      '<div class="applicant-card" data-dev-link="' + esc(p.applicant_x) + '" tabindex="0">' +
      avatarHtml(p.applicant_github, dev && dev.name, p.applicant_x) +
      '<div class="applicant-meta">' +
      '<div class="dev-names"><span class="dev-name">' + esc((dev && dev.name) || p.applicant_x) + "</span>" +
      '<span class="dev-x">@' + esc(p.applicant_x) + "</span></div>" +
      (p.applicant_github
        ? '<div class="dev-gh">gh: ' + esc(p.applicant_github) + (dev && dev.identity_confidence ? " · " + esc(IDENTITY_LABELS[dev.identity_confidence] || "") : "") + "</div>"
        : '<div class="dev-gh" style="color:var(--faint)">GitHub 身份未在来源中显式给出</div>') +
      (dev ? '<div class="dev-badges" style="margin-top:8px">' + intentBadge(dev.intent) + identityBadge(dev.identity_confidence) + "</div>" : "") +
      '<div class="applicant-hint">点击查看开发者档案 →</div>' +
      "</div></div>" +
      (dev && dev.identity_confidence === "unconfirmed"
        ? '<p class="identity-note">注：仓库 owner 与报名者 GitHub 身份不自动等同；身份置信度以报名来源为准。</p>'
        : "") +
      "</div>"
    : "";

  box.innerHTML =
    '<button class="detail-back" data-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>返回目录</button>' +
    '<div class="detail-head">' +
    '<div class="detail-kicker">' + badges + "</div>" +
    '<h1 class="detail-title"><span class="owner">' + esc(name.split("/")[0]) + " /</span> " + esc(name.split("/").slice(1).join("/")) + "</h1>" +
    (p.description ? '<p class="detail-desc">' + mdInline(p.description) + "</p>" : "") +
    (p.description_source
      ? '<p class="detail-source mono">简介来源：' + esc({
          github_description: "GitHub repository description",
          readme_paragraph: "README 首段启发式",
          source_or_existing: "报名来源 / 已有字段",
        }[p.description_source] || p.description_source) + "</p>"
      : "") +
    '<div class="detail-links">' +
    '<a class="btn btn-primary" href="' + esc(p.url) + '" target="_blank" rel="noopener">GitHub 仓库 ↗</a>' +
    (p.homepage ? '<a class="btn btn-ghost" href="' + esc(p.homepage) + '" target="_blank" rel="noopener">项目主页 ↗</a>' : "") +
    (p.docs_url ? '<a class="btn btn-ghost" href="' + esc(p.docs_url) + '" target="_blank" rel="noopener">文档 ↗</a>' : "") +
    (Array.isArray(p.demo_urls) ? p.demo_urls.slice(0, 2).map(function (u, i) {
      return '<a class="btn btn-ghost" href="' + esc(u) + '" target="_blank" rel="noopener">Demo' + (p.demo_urls.length > 1 ? " " + (i + 1) : "") + " ↗</a>";
    }).join("") : "") +
    "</div></div>" +
    '<div class="stat-grid">' + stats.map(([v, l]) =>
      '<div class="stat-cell"><div class="kpi-num">' + v + '</div><div class="kpi-label">' + l + "</div></div>").join("") + "</div>" +
    langBar + topics + applicant + readme +
    '<div style="height:80px"></div>';

  bindBack(box);
  const ac = box.querySelector("[data-dev-link]");
  if (ac) {
    const go = () => { location.hash = devRoute(ac.getAttribute("data-dev-link")); };
    ac.addEventListener("click", go);
    ac.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  }
}

function bindBack(box) {
  const b = box.querySelector("[data-back]");
  if (b) b.addEventListener("click", () => history.length > 1 ? history.back() : (location.hash = "#/projects"));
}

/* ============================================================
   视图：开发者目录
   ============================================================ */
const DV_PAGE = 24;
const dvState = { q: "", intent: "all", identity: "all", has: "all", page: 1 };

function dvFiltered() {
  let list = App.developers;
  if (dvState.intent !== "all") list = list.filter(d => d.intent === dvState.intent);
  if (dvState.identity !== "all") list = list.filter(d => d.identity_confidence === dvState.identity);
  if (dvState.has === "yes") list = list.filter(d => (d.project_count || 0) > 0);
  if (dvState.has === "no") list = list.filter(d => !(d.project_count > 0));
  if (dvState.q) {
    const q = dvState.q.toLowerCase();
    list = list.filter(d =>
      (d.x || "").toLowerCase().includes(q) ||
      (d.github || "").toLowerCase().includes(q) ||
      (d.name || "").toLowerCase().includes(q) ||
      (d.excerpt || "").toLowerCase().includes(q) ||
      (d.bio || "").toLowerCase().includes(q) ||
      (d.website || "").toLowerCase().includes(q) ||
      (d.company || "").toLowerCase().includes(q) ||
      (d.location || "").toLowerCase().includes(q)
    );
  }
  return list;
}

function renderDevelopersBody() {
  const list = dvFiltered();
  const pages = Math.max(1, Math.ceil(list.length / DV_PAGE));
  dvState.page = Math.min(Math.max(1, dvState.page), pages);
  const slice = list.slice((dvState.page - 1) * DV_PAGE, dvState.page * DV_PAGE);
  $("#devList").innerHTML = slice.length
    ? slice.map(devCard).join("")
    : '<div class="empty-state" style="grid-column:1/-1">没有符合条件的开发者。</div>';
  $("#devMeta").textContent =
    "共 " + fmtNum(App.developers.length) + " 位开发者" +
    (list.length === App.developers.length ? "" : " · 筛选后 " + fmtNum(list.length) + " 位") +
    (dvState.q ? " · 搜索「" + dvState.q + "」" : "");
  $("#devPager").innerHTML = pagerHtml(dvState.page, pages, list.length, DV_PAGE);
  observeReveals();
}

function dvSyncHash() {
  const q = new URLSearchParams();
  if (dvState.q) q.set("q", dvState.q);
  if (dvState.intent !== "all") q.set("intent", dvState.intent);
  if (dvState.identity !== "all") q.set("identity", dvState.identity);
  if (dvState.has !== "all") q.set("has", dvState.has);
  if (dvState.page > 1) q.set("page", String(dvState.page));
  const s = q.toString();
  history.replaceState(null, "", "#/developers" + (s ? "?" + s : ""));
}

function renderDevelopers(query) {
  dvState.q = query.q || "";
  dvState.intent = query.intent || "all";
  dvState.identity = query.identity || "all";
  dvState.has = query.has || "all";
  dvState.page = parseInt(query.page || "1", 10) || 1;

  const search = $("#devSearch");
  search.value = dvState.q;
  search.oninput = debounce(() => {
    dvState.q = search.value.trim(); dvState.page = 1;
    dvSyncHash(); renderDevelopersBody();
  }, 220);

  $("#devIntent").value = dvState.intent;
  $("#devIntent").onchange = e => { dvState.intent = e.target.value; dvState.page = 1; dvSyncHash(); renderDevelopersBody(); };
  $("#devIdentity").value = dvState.identity;
  $("#devIdentity").onchange = e => { dvState.identity = e.target.value; dvState.page = 1; dvSyncHash(); renderDevelopersBody(); };
  $("#devHasProject").value = dvState.has;
  $("#devHasProject").onchange = e => { dvState.has = e.target.value; dvState.page = 1; dvSyncHash(); renderDevelopersBody(); };

  bindDevClicks($("#devList"));
  bindPager($("#devPager"), p => { dvState.page = p; dvSyncHash(); renderDevelopersBody(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  renderDevelopersBody();
}

/* ============================================================
   视图：开发者详情
   ============================================================ */
function renderDeveloperDetail(params) {
  const x = decodeURIComponent(params.handle);
  const d = App.devByX.get(x);
  const box = $("#developerDetail");
  if (!d) {
    box.innerHTML =
      '<button class="detail-back" data-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>返回</button>' +
      '<div class="empty-state">没有找到开发者 <b>@' + esc(x) + "</b>。</div>";
    bindBack(box);
    return;
  }
  const projs = (d.projects || []).slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));
  const projCards = projs.length
    ? '<div class="detail-sec"><h3>代表项目 <span class="panel-hint">' + projs.length + " 个</span></h3>" +
      '<div class="card-grid">' + projs.map(p => projectCard({
        name: p.name, url: p.url, stars: p.stars, language: p.language, category: p.category,
        deepseek_native: p.deepseek_native, relevance: p.relevance, description: p.description,
        homepage: p.homepage, docs_url: p.docs_url,
        applicant_x: d.x, applicant_github: d.github,
      })).join("") + "</div></div>"
    : '<div class="detail-sec"><div class="empty-state">档案中没有挂接代表项目。</div></div>';

  const metaBits = [
    d.company ? '<span class="dev-meta-chip">🏢 ' + esc(d.company) + "</span>" : "",
    d.location ? '<span class="dev-meta-chip">📍 ' + esc(d.location) + "</span>" : "",
    d.followers != null ? '<span class="dev-meta-chip">GitHub followers ' + fmtNum(d.followers) + "</span>" : "",
    d.public_repos != null ? '<span class="dev-meta-chip">public repos ' + fmtNum(d.public_repos) + "</span>" : "",
  ].filter(Boolean).join("");

  box.innerHTML =
    '<button class="detail-back" data-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>返回目录</button>' +
    '<div class="dev-profile">' +
    avatarHtml(d.github, d.name, d.x) +
    '<div style="flex:1;min-width:0">' +
    '<div class="detail-kicker">' + intentBadge(d.intent) + identityBadge(d.identity_confidence) + "</div>" +
    '<h1 class="dev-profile-name">' + esc(d.name || d.x) + "</h1>" +
    '<div class="dev-profile-handles">' +
    '<a href="' + esc(d.x_url || ("https://x.com/" + d.x)) + '" target="_blank" rel="noopener">X @' + esc(d.x) + " ↗</a>" +
    (d.github ? '<a href="' + esc(d.github_url || ("https://github.com/" + d.github)) + '" target="_blank" rel="noopener">GitHub /' + esc(d.github) + " ↗</a>" : "") +
    (d.website ? '<a href="' + esc(d.website) + '" target="_blank" rel="noopener">个人网站 ↗</a>' : "") +
    (d.twitter ? '<a href="https://x.com/' + encodeURIComponent(d.twitter) + '" target="_blank" rel="noopener">GH-linked @' + esc(d.twitter) + " ↗</a>" : "") +
    "</div>" +
    (metaBits ? '<div class="dev-meta-row">' + metaBits + "</div>" : "") +
    (d.bio ? '<p class="dev-bio">' + mdInline(d.bio) + "</p>" : "") +
    (d.identity_confidence === "unconfirmed"
      ? '<p class="identity-note">GitHub 身份未在报名来源中显式给出，标记为「未确认」——这是档案的诚实策略，不是数据错误。</p>'
      : "") +
    (d.excerpt ? '<blockquote class="dev-quote">' + mdInline(d.excerpt) + "</blockquote>" : "") +
    (d.bio || d.website
      ? '<p class="detail-source mono">公开资料来自 GitHub User API 快照，非人工背书。</p>'
      : "") +
    "</div></div>" +
    projCards +
    '<div style="height:80px"></div>';

  bindBack(box);
  bindCardClicks(box);
}

/* ============================================================
   视图：关于
   ============================================================ */
function renderAbout() {
  $("#aboutSnapshot").textContent = App.stats.snapshot_id || "—";
  const prepared = App.stats.prepared_at ? new Date(App.stats.prepared_at) : null;
  $("#aboutPrepared").textContent = prepared && !isNaN(prepared)
    ? prepared.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false })
    : "—";
}

/* ============================================================
   路由
   ============================================================ */
function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  const segs = pathPart.split("/").filter(Boolean);
  const query = {};
  if (queryPart) new URLSearchParams(queryPart).forEach((v, k) => { query[k] = v; });
  return { segs, query };
}

function setActiveView(id) {
  $$(".view").forEach(v => v.classList.remove("active"));
  const el = $("#view-" + id);
  if (el) el.classList.add("active");
  const navKey = { home: "home", leaderboard: "leaderboard", categories: "categories", projects: "projects", project: "projects", developers: "developers", developer: "developers", about: "about" }[id];
  $$("[data-nav]").forEach(a => a.classList.toggle("active", a.getAttribute("data-nav") === navKey));
}

const TITLES = {
  home: "Harness Index · DeepSeek Harness 内测报名档案",
  leaderboard: "排行榜 · Harness Index",
  categories: "赛道索引 · Harness Index",
  projects: "项目目录 · Harness Index",
  project: "项目详情 · Harness Index",
  developers: "开发者目录 · Harness Index",
  developer: "开发者档案 · Harness Index",
  about: "关于 · Harness Index",
};

function route() {
  const { segs, query } = parseHash();
  let view = "home";
  const params = {};

  if (segs[0] === "leaderboard") view = "leaderboard";
  else if (segs[0] === "categories") view = "categories";
  else if (segs[0] === "projects") view = "projects";
  else if (segs[0] === "project" && segs.length >= 3) { view = "project"; params.owner = segs[1]; params.repo = segs.slice(2).join("/"); }
  else if (segs[0] === "developers") view = "developers";
  else if (segs[0] === "developer" && segs[1]) { view = "developer"; params.handle = segs[1]; }
  else if (segs[0] === "about") view = "about";

  document.title = TITLES[view] || TITLES.home;
  setActiveView(view);

  if (view === "home") renderHome();
  else if (view === "leaderboard") renderLeaderboard(query);
  else if (view === "categories") renderCategories();
  else if (view === "projects") renderProjects(query);
  else if (view === "project") renderProjectDetail(params);
  else if (view === "developers") renderDevelopers(query);
  else if (view === "developer") renderDeveloperDetail(params);
  else if (view === "about") renderAbout();

  window.scrollTo(0, 0);
  observeReveals();
  $("#mobileMenu").classList.remove("open");
  $("#hamburger").classList.remove("open");
  $("#hamburger").setAttribute("aria-expanded", "false");
}

/* ============================================================
   全局交互
   ============================================================ */
function initChrome() {
  const nav = $("#siteNav");
  const toTop = $("#toTop");
  window.addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 8);
    toTop.classList.toggle("show", window.scrollY > 600);
  }, { passive: true });
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const burger = $("#hamburger");
  burger.addEventListener("click", () => {
    const menu = $("#mobileMenu");
    const open = menu.classList.toggle("open");
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
  });

  // 导航搜索按钮 → 项目目录并聚焦
  $("#navSearchBtn").addEventListener("click", () => {
    if (parseHash().segs[0] === "projects") {
      $("#projSearch").focus();
    } else {
      location.hash = "#/projects";
      setTimeout(() => { const s = $("#projSearch"); if (s) s.focus(); }, 60);
    }
  });

  // "/" 快捷聚焦搜索
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    e.preventDefault();
    const { segs } = parseHash();
    if (segs[0] === "projects") $("#projSearch").focus();
    else if (segs[0] === "developers") $("#devSearch").focus();
    else {
      location.hash = "#/projects";
      setTimeout(() => { const s = $("#projSearch"); if (s) s.focus(); }, 60);
    }
  });
}

/* ---------- 启动 ---------- */
(async function boot() {
  initTheme();
  initChrome();
  fillTimestamps();
  try {
    await loadData();
  } catch (err) {
    $("#bootLoading").innerHTML =
      '<div class="empty-state" style="margin-top:120px">数据加载失败。请通过本地静态服务访问（如 <code>npx serve site</code>），而不是 file:// 直开。</div>';
    console.error(err);
    return;
  }
  $("#bootLoading").classList.add("hidden");
  $("#appRoot").classList.remove("hidden");
  window.addEventListener("hashchange", route);
  route();
})();
