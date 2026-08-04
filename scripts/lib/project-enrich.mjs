/**
 * Offline helpers: objective intro + external links from GitHub snapshot fields.
 * No network. Pure text heuristics on description / README / homepage.
 */

const BAD_HOST_RE =
  /(?:github\.com|githubusercontent\.com|raw\.github|img\.shields\.io|shields\.io|badge\.fury|travis-ci|circleci\.com|codecov\.io|coveralls\.io|appveyor\.com|gitpod\.io|codesandbox\.io|stackblitz\.com|buymeacoffee\.com|ko-fi\.com|opencollective\.com|patreon\.com|liberapay\.com|paypal\.com|discord\.gg|discord\.com\/invite|t\.me\/|twitter\.com|x\.com|youtube\.com|youtu\.be|npmjs\.com|pypi\.org|crates\.io|hub\.docker\.com|colab\.research|huggingface\.co\/spaces)/i;

const DOCS_HOST_RE =
  /(?:readthedocs\.|gitbook\.|notion\.|docusaurus|vitepress|mkdocs|docs\.|developer\.|dev\.|wiki\.|handbook)/i;

/**
 * Normalize a candidate URL; return null if invalid / low-value.
 */
export function normalizeHttpUrl(raw) {
  if (!raw || typeof raw !== "string") return null;
  let s = raw.trim().replace(/[),.]+$/, "");
  if (!s || s.length < 8) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    if (u.hostname === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname))
      return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function isBadgeOrNoiseUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (BAD_HOST_RE.test(host + u.pathname)) return true;
    if (/\.(svg|png|jpg|jpeg|gif|webp)(?:$|\?)/i.test(u.pathname)) return true;
    if (/\/badge|\/shield|\/workflow|\/actions\//i.test(u.pathname)) return true;
    return false;
  } catch {
    return true;
  }
}

/**
 * First meaningful prose paragraph from README excerpt → objective intro.
 */
export function firstParagraphFromReadme(excerpt) {
  if (!excerpt) return null;
  // strip HTML tags for intro (keep text)
  let text = String(excerpt)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\r\n/g, "\n");

  const lines = text.split("\n").map((l) => l.trim());
  const buf = [];
  for (const line of lines) {
    if (!line) {
      if (buf.length) break;
      continue;
    }
    if (/^#+\s/.test(line)) continue;
    if (/^\[!\[|^!\[|^---$|^```|^===|^___/.test(line)) continue;
    if (/^\[.*\]:\s*\S+/.test(line)) continue;
    if (/^[-*+]\s+/.test(line) && buf.length === 0) continue; // skip bare lists as intro
    if (/^[:|]/.test(line)) continue;
    buf.push(line.replace(/^>\s*/, "").replace(/\|/g, " "));
    if (buf.join(" ").length > 50) break;
  }
  let s = buf.join(" ").replace(/\s+/g, " ").trim();
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  s = s.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
  if (s.length < 16) return null;
  return s.slice(0, 320);
}

/**
 * Pick best objective project intro (prefer GitHub description over noisy source).
 */
export function pickObjectiveDescription({
  current,
  ghDescription,
  readmeExcerpt,
}) {
  const gh = (ghDescription || "").trim();
  const cur = (current || "").trim();
  const fromReadme = firstParagraphFromReadme(readmeExcerpt);

  const score = (s) => {
    if (!s) return -1;
    let n = Math.min(s.length, 200);
    // penalize pure signup chatter
    if (/报名|内测|申请|私信|DM|hello|hi[,!]/i.test(s) && s.length < 80) n -= 40;
    if (/^https?:\/\//i.test(s)) n -= 30;
    return n;
  };

  const candidates = [
    { s: gh, src: "github_description" },
    { s: cur, src: "source_or_existing" },
    { s: fromReadme, src: "readme_paragraph" },
  ].filter((c) => c.s);

  candidates.sort((a, b) => score(b.s) - score(a.s));
  if (!candidates.length) return { description: null, source: null };
  const best = candidates[0];
  return {
    description: best.s.slice(0, 400),
    source: best.src,
  };
}

/**
 * Extract homepage + docs + other external links from README + known homepage.
 */
export function extractExternalLinks({ homepage, readmeExcerpt, githubUrl }) {
  const found = [];
  const push = (url, kind, conf) => {
    const n = normalizeHttpUrl(url);
    if (!n || isBadgeOrNoiseUrl(n)) return;
    // skip repo self
    if (githubUrl && n.replace(/\/$/, "").toLowerCase() === githubUrl.replace(/\/$/, "").toLowerCase())
      return;
    if (found.some((x) => x.url === n)) return;
    found.push({ url: n, kind, confidence: conf });
  };

  if (homepage) push(homepage, "homepage", "github_field");

  const text = String(readmeExcerpt || "");
  // labeled links
  const labeled =
    /(?:homepage|home\s*page|website|官网|主页|文档|docs|documentation|project\s*site|live\s*demo|demo)[:\s|]*\(?\s*(https?:\/\/[^\s)\]>'"]+)/gi;
  let m;
  while ((m = labeled.exec(text))) {
    const label = m[0].toLowerCase();
    const kind = /docs|文档|documentation/.test(label)
      ? "docs"
      : /demo/.test(label)
        ? "demo"
        : "homepage";
    push(m[1], kind, "readme_label");
  }

  // markdown links [Website](url) etc.
  const md =
    /\[([^\]]{1,40})\]\((https?:\/\/[^)\s]+)\)/gi;
  while ((m = md.exec(text))) {
    const label = m[1].toLowerCase();
    if (
      /home|website|官网|主页|docs|文档|demo|live|site|portal|app/.test(label)
    ) {
      const kind = /docs|文档/.test(label)
        ? "docs"
        : /demo|live|app/.test(label)
          ? "demo"
          : "homepage";
      push(m[2], kind, "readme_md_link");
    }
  }

  // bare URLs in first ~2500 chars
  const head = text.slice(0, 2500);
  const bare = head.match(/https?:\/\/[^\s)\]>'"}{]+/g) || [];
  for (const u of bare) {
    try {
      const host = new URL(normalizeHttpUrl(u) || "http://x").hostname;
      if (DOCS_HOST_RE.test(host)) push(u, "docs", "readme_url");
      else if (!isBadgeOrNoiseUrl(normalizeHttpUrl(u) || "")) {
        // only promote as homepage if no homepage yet and looks like product domain
        if (!found.some((x) => x.kind === "homepage")) {
          push(u, "homepage_candidate", "readme_url");
        }
      }
    } catch {
      /* ignore */
    }
  }

  let home =
    found.find((x) => x.kind === "homepage") ||
    found.find((x) => x.kind === "homepage_candidate") ||
    null;
  // demote github.io pages? keep — often valid project pages
  const docs =
    found.find((x) => x.kind === "docs" && x.url !== home?.url) || null;
  const demos = found
    .filter((x) => x.kind === "demo" && x.url !== home?.url && x.url !== docs?.url)
    .slice(0, 3);

  const extras = found
    .filter(
      (x) =>
        x !== home &&
        x !== docs &&
        !demos.includes(x) &&
        x.kind !== "homepage_candidate"
    )
    .slice(0, 5);

  return {
    homepage: home ? home.url : null,
    homepage_source: home ? home.confidence : null,
    docs_url: docs ? docs.url : null,
    demo_urls: demos.map((d) => d.url),
    extra_links: extras.map((e) => ({ url: e.url, kind: e.kind })),
  };
}
