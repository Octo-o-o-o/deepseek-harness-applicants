#!/usr/bin/env node
/**
 * Enrich GitHub user profiles for applicants with explicit github_username.
 *
 * Fetches via `gh api users/{login}` (no browser, no X API):
 *   name, bio, blog, company, location, twitter_username, avatar_url,
 *   html_url, public_repos, followers, following, created_at
 *
 * Output: raw-data/github/users-snapshot.json
 *
 * Usage:
 *   node scripts/enrich-github-users.mjs
 *   node scripts/enrich-github-users.mjs --force   # re-fetch all
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileP = promisify(execFile);
const APPLICANTS = "data/applicants.json";
const OUT = "raw-data/github/users-snapshot.json";
const CONCURRENCY = 8;
const force = process.argv.includes("--force");

const a = JSON.parse(readFileSync(APPLICANTS, "utf8"));
const usernames = [
  ...new Set(
    a.applicants
      .map((d) => (d.github_username || "").trim())
      .filter((u) => u && !u.includes("@") && /^[A-Za-z0-9-][A-Za-z0-9_-]{0,38}$/.test(u))
  ),
].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()));

let prev = { users: {}, stats: {} };
if (existsSync(OUT)) {
  try {
    prev = JSON.parse(readFileSync(OUT, "utf8"));
    if (!prev.users) prev.users = {};
  } catch {
    prev = { users: {} };
  }
}

const pending = force
  ? usernames
  : usernames.filter((u) => {
      const key = u.toLowerCase();
      const hit = prev.users[key];
      return !hit || hit.status !== "ok";
    });

console.error(
  `GitHub users: total=${usernames.length} cached_ok=${usernames.length - pending.length} pending=${pending.length}`
);

function ghUser(login) {
  return execFileP(
    "gh",
    [
      "api",
      `users/${login}`,
      "--jq",
      "{login,name,bio,blog,company,location,twitter_username,avatar_url,html_url,public_repos,followers,following,created_at,type}",
    ],
    { encoding: "utf8", maxBuffer: 2 * 1024 * 1024, timeout: 45000 }
  ).then((r) => {
    const t = r.stdout.trim();
    if (!t) return null;
    return JSON.parse(t);
  });
}

/** Normalize blog/website field from GitHub user profile. */
function normalizeWebsite(blog) {
  if (!blog || typeof blog !== "string") return null;
  let s = blog.trim();
  if (!s) return null;
  if (/^mailto:/i.test(s)) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    return u.toString().replace(/\/$/, "") === u.origin ? u.origin + "/" : u.toString();
  } catch {
    return null;
  }
}

async function pool(items, limit, worker) {
  let i = 0;
  const results = new Array(items.length);
  async function run() {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

const captured_at = new Date().toISOString();
let ok = 0;
let notFound = 0;
let err = 0;

await pool(pending, CONCURRENCY, async (login, idx) => {
  const key = login.toLowerCase();
  try {
    const u = await ghUser(login);
    if (!u || !u.login) {
      prev.users[key] = {
        status: "error",
        login,
        error: "empty payload",
        fetched_at: captured_at,
      };
      err++;
    } else {
      prev.users[key] = {
        status: "ok",
        login: u.login,
        name: u.name || null,
        bio: u.bio || null,
        blog: u.blog || null,
        website: normalizeWebsite(u.blog),
        company: u.company || null,
        location: u.location || null,
        twitter_username: u.twitter_username || null,
        avatar_url: u.avatar_url || null,
        html_url: u.html_url || null,
        public_repos: u.public_repos ?? null,
        followers: u.followers ?? null,
        following: u.following ?? null,
        created_at: u.created_at || null,
        type: u.type || null,
        fetched_at: captured_at,
      };
      ok++;
    }
  } catch (e) {
    const msg = String(e.stderr || e.message || e).slice(0, 300);
    if (/404|Not Found/i.test(msg)) {
      prev.users[key] = {
        status: "not_found",
        login,
        error: "not_found",
        fetched_at: captured_at,
      };
      notFound++;
    } else {
      prev.users[key] = {
        status: "error",
        login,
        error: msg,
        fetched_at: captured_at,
      };
      err++;
    }
  }
  if ((idx + 1) % 40 === 0 || idx + 1 === pending.length) {
    console.error(`progress ${idx + 1}/${pending.length}`);
  }
});

// Drop users no longer in applicant set (keep orphan cache? keep all for evidence)
mkdirSync("raw-data/github", { recursive: true });
const stats = {
  requested: usernames.length,
  pending_this_run: pending.length,
  ok: Object.values(prev.users).filter((u) => u.status === "ok").length,
  not_found: Object.values(prev.users).filter((u) => u.status === "not_found")
    .length,
  error: Object.values(prev.users).filter((u) => u.status === "error").length,
  run: { ok, not_found: notFound, error: err, captured_at },
};

const out = {
  captured_at,
  source: "gh api users/{login}",
  applicants_with_github: usernames.length,
  stats,
  users: prev.users,
};

writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify({ ok: true, out: OUT, stats }, null, 2));
