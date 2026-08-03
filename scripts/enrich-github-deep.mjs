#!/usr/bin/env node
/**
 * Deep GitHub metadata enrichment WITHOUT cloning code.
 *
 * For each repo in raw-data/github/repos-snapshot.json with status=ok,
 * fetch via `gh api` only:
 *  - extended repo fields (fork, size, owner_type, open_issues, ...)
 *  - /languages
 *  - /readme (decoded text, truncated; not a full clone)
 *  - /releases/latest (if any)
 *
 * Skips repos that already have deep_enriched_at unless --force.
 * Concurrency limited; no git clone.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileP = promisify(execFile);
const OUT = "raw-data/github/repos-snapshot.json";
const LEGACY = "raw-data/github-repos-snapshot.json";
const CONCURRENCY = 6;
const README_MAX = 2000;
const force = process.argv.includes("--force");

const snap = JSON.parse(readFileSync(OUT, "utf8"));
const captured_at = new Date().toISOString();

function ghJson(path, jq = null) {
  const args = ["api", path];
  if (jq) args.push("--jq", jq);
  return execFileP("gh", args, {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
    timeout: 60000,
  }).then((r) => {
    const t = r.stdout.trim();
    if (!t) return null;
    try {
      return JSON.parse(t);
    } catch {
      return t;
    }
  });
}

function decodeReadme(obj) {
  if (!obj || !obj.content) return null;
  try {
    const buf = Buffer.from(obj.content.replace(/\n/g, ""), "base64");
    let text = buf.toString("utf8");
    // strip HTML tags lightly, keep markdown
    text = text.replace(/\r\n/g, "\n");
    if (text.length > README_MAX) text = text.slice(0, README_MAX) + "\n…";
    return {
      name: obj.name || "README",
      path: obj.path || null,
      size: obj.size || null,
      excerpt: text,
    };
  } catch {
    return null;
  }
}

async function enrichOne(fullName, prev) {
  const base = fullName;
  try {
    const [repo, languages, readme, release] = await Promise.all([
      ghJson(
        `repos/${base}`,
        "{full_name,html_url,description,stargazers_count,forks_count,watchers_count,open_issues_count,created_at,pushed_at,updated_at,language,archived,disabled,default_branch,homepage,topics,license:(.license.spdx_id // null),owner_login:.owner.login,owner_type:.owner.type,size,fork,is_template,has_issues,has_projects,has_wiki,has_pages,has_downloads,has_discussions,visibility,allow_forking,network_count,subscribers_count,parent:(.parent.full_name // null),source:(.source.full_name // null)}"
      ),
      ghJson(`repos/${base}/languages`).catch(() => null),
      ghJson(`repos/${base}/readme`).catch(() => null),
      ghJson(
        `repos/${base}/releases/latest`,
        "{tag_name,name,published_at,prerelease,draft,html_url}"
      ).catch(() => null),
    ]);

    if (!repo || !repo.full_name) {
      return {
        ...prev,
        status: prev?.status || "error",
        deep_error: "empty repo payload",
        deep_enriched_at: captured_at,
      };
    }

    const readmeDecoded = decodeReadme(readme);
    // languages: sort by bytes desc, keep top 8 + total
    let languages_top = null;
    let languages_total_bytes = null;
    if (languages && typeof languages === "object") {
      const entries = Object.entries(languages).sort((a, b) => b[1] - a[1]);
      languages_total_bytes = entries.reduce((s, [, n]) => s + n, 0);
      languages_top = entries.slice(0, 8).map(([lang, bytes]) => ({
        language: lang,
        bytes,
        pct:
          languages_total_bytes > 0
            ? Math.round((bytes / languages_total_bytes) * 1000) / 10
            : 0,
      }));
    }

    return {
      status: "ok",
      ...repo,
      languages_top,
      languages_total_bytes,
      readme: readmeDecoded,
      latest_release: release && release.tag_name ? release : null,
      fetched_at: prev?.fetched_at || captured_at,
      deep_enriched_at: captured_at,
    };
  } catch (e) {
    const msg = String(e.stderr || e.message || e).slice(0, 400);
    if (/404|Not Found/i.test(msg)) {
      return {
        status: "not_found",
        full_name: fullName,
        deep_enriched_at: captured_at,
        error: "404",
      };
    }
    return {
      ...prev,
      status: prev?.status || "error",
      deep_error: msg,
      deep_enriched_at: captured_at,
    };
  }
}

const keys = Object.keys(snap.repos || {});
const pending = keys.filter((k) => {
  const r = snap.repos[k];
  if (!r || r.status !== "ok") return false;
  if (force) return true;
  return !r.deep_enriched_at;
});

console.error(
  `Deep enrich: total_ok_candidates=${keys.filter((k) => snap.repos[k]?.status === "ok").length} pending=${pending.length} force=${force}`
);

async function pool(items, n, fn) {
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      const key = items[idx];
      const full =
        snap.repos[key].full_name ||
        key.includes("/")
          ? snap.repos[key].full_name || key
          : key;
      // prefer canonical full_name casing from cache
      const name = snap.repos[key].full_name || key;
      snap.repos[key] = await fn(name, snap.repos[key]);
      if ((idx + 1) % 20 === 0 || idx + 1 === items.length) {
        console.error(`deep progress ${idx + 1}/${items.length}`);
        // checkpoint
        snap.deep_captured_at = captured_at;
        writeFileSync(OUT, JSON.stringify(snap, null, 2));
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(n, Math.max(items.length, 1)) }, () =>
      worker()
    )
  );
}

await pool(pending, CONCURRENCY, enrichOne);

// recount stats
let ok = 0,
  nf = 0,
  er = 0,
  deep = 0;
for (const r of Object.values(snap.repos)) {
  if (r.status === "ok") ok++;
  else if (r.status === "not_found") nf++;
  else er++;
  if (r.deep_enriched_at && r.status === "ok") deep++;
}
snap.stats = {
  ...(snap.stats || {}),
  ok,
  not_found: nf,
  error: er,
  deep_enriched_ok: deep,
};
snap.deep_captured_at = captured_at;
mkdirSync("raw-data/github", { recursive: true });
writeFileSync(OUT, JSON.stringify(snap, null, 2));
writeFileSync(LEGACY, JSON.stringify(snap, null, 2));
console.log(JSON.stringify(snap.stats, null, 2));
