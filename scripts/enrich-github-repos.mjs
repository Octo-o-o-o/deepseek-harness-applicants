#!/usr/bin/env node
/**
 * Enrich GitHub repositories via `gh api`.
 * Input: raw-data/repo-list.json  ["owner/repo", ...]
 * Output: raw-data/github/repos-snapshot.json
 *
 * Fields: full_name, html_url, description, stargazers_count, forks_count,
 *         created_at, pushed_at, updated_at, language, archived, default_branch,
 *         owner_login, topics, homepage, license, status (ok|not_found|error)
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import { execFileSync } from "child_process";

const LIST_PATH = "raw-data/repo-list.json";
const OUT_PATH = "raw-data/github/repos-snapshot.json";
const CONCURRENCY = 8;

const repos = JSON.parse(readFileSync(LIST_PATH, "utf8"));
const existingPath = existsSync(OUT_PATH) ? OUT_PATH : null;
const existing = existingPath
  ? JSON.parse(readFileSync(existingPath, "utf8"))
  : { captured_at: null, repos: {} };

const cache = existing.repos || {};
const captured_at = new Date().toISOString();
const pending = repos.filter((r) => {
  const prev = cache[r.toLowerCase()];
  return !prev || prev.status === "error";
});
const requested = new Set(repos.map((r) => r.toLowerCase()));

console.error(
  `Total ${repos.length}, cached ok ${Object.values(cache).filter((x) => x.status === "ok").length}, pending ${pending.length}`
);

function fetchOne(fullName) {
  try {
    const raw = execFileSync(
      "gh",
      [
        "api",
        `repos/${fullName}`,
        "--jq",
        "{full_name,html_url,description,stargazers_count,forks_count,created_at,pushed_at,updated_at,language,archived,default_branch,homepage,topics,license:(.license.spdx_id // null),owner_login:.owner.login,open_issues_count}",
      ],
      { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 }
    );
    const data = JSON.parse(raw);
    return { status: "ok", ...data, fetched_at: captured_at };
  } catch (e) {
    const msg = String(e.stderr || e.message || e);
    if (msg.includes("404") || msg.includes("Not Found")) {
      return {
        status: "not_found",
        full_name: fullName,
        fetched_at: captured_at,
        error: "404",
      };
    }
    return {
      status: "error",
      full_name: fullName,
      fetched_at: captured_at,
      error: msg.slice(0, 300),
    };
  }
}

async function runPool(items, concurrency, worker) {
  let i = 0;
  const results = [];
  async function loop() {
    while (i < items.length) {
      const idx = i++;
      const item = items[idx];
      results[idx] = await worker(item, idx);
      if ((idx + 1) % 20 === 0 || idx + 1 === items.length) {
        console.error(`progress ${idx + 1}/${items.length}`);
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => loop())
  );
  return results;
}

const fetched = await runPool(pending, CONCURRENCY, async (name) => {
  // tiny delay to be polite
  await new Promise((r) => setTimeout(r, 50));
  const result = fetchOne(name);
  cache[name.toLowerCase()] = result;
  return result;
});

const out = {
  captured_at,
  source: "GitHub REST API via gh cli",
  total_requested: repos.length,
  stats: {
    ok: 0,
    not_found: 0,
    error: 0,
  },
  repos: {},
};

// Evidence preservation: keep cached entries even when they are no longer in
// the current repo-list (e.g. repos mentioned without a URL, or renamed
// links). The snapshot layer is append-only; refreshing must never delete.
for (const [key, rec] of Object.entries(cache)) {
  if (!requested.has(key)) out.repos[key] = rec;
}
for (const name of repos) {
  const key = name.toLowerCase();
  const rec = cache[key];
  if (rec) out.repos[key] = rec;
}
for (const [key, rec] of Object.entries(out.repos)) {
  if (rec.status === "ok") out.stats.ok++;
  else if (rec.status === "not_found") out.stats.not_found++;
  else out.stats.error++;
}

writeFileSync(OUT_PATH, JSON.stringify(out, null, 2));
console.error("Wrote", OUT_PATH, out.stats);
console.log(JSON.stringify(out.stats));
