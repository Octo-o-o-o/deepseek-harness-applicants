#!/usr/bin/env node
/**
 * Scheme B: fetch conversation replies via X API v2 Recent Search.
 *
 * Auth: X_BEARER_TOKEN env var, or .env in repo root (KEY=VALUE lines).
 *
 * Output: raw-data/x/replies-import.json
 *
 * Usage:
 *   X_BEARER_TOKEN=... node scripts/fetch-x-replies-api.mjs
 *   node scripts/fetch-x-replies-api.mjs --conversation 2083519855203078320
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { resolve } from "path";

const CONVERSATION_DEFAULT = "2083519855203078320";
const OUT = "raw-data/x/replies-import.json";
const STATE = "raw-data/x/api-fetch-state.json";

function loadEnvFile() {
  const p = resolve(process.cwd(), ".env");
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    )
      v = v.slice(1, -1);
    if (!process.env[k]) process.env[k] = v;
  }
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

loadEnvFile();

const token = process.env.X_BEARER_TOKEN || process.env.TWITTER_BEARER_TOKEN;
if (!token) {
  console.error(
    "Missing X_BEARER_TOKEN. Put it in .env or export it. See docs/x-api-scheme-B.md"
  );
  process.exit(1);
}

const conversationId = arg("--conversation", CONVERSATION_DEFAULT);
const sleepMs = Number(arg("--sleep-ms", "1200"));
const maxPages = Number(arg("--max-pages", "500"));
// Exclude retweets of replies; keep replies & quote replies in thread
const query =
  arg("--query", null) ||
  `conversation_id:${conversationId} -is:retweet`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchPage(nextToken) {
  const params = new URLSearchParams({
    query,
    max_results: "100",
    "tweet.fields":
      "created_at,author_id,conversation_id,public_metrics,in_reply_to_user_id,lang,entities",
    expansions: "author_id",
    "user.fields": "username,name,description",
  });
  if (nextToken) params.set("next_token", nextToken);

  const url = `https://api.twitter.com/2/tweets/search/recent?${params}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "User-Agent": "deepseek-harness-applicants-archive/1.0",
    },
  });

  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 500) };
  }

  if (res.status === 429) {
    const reset = res.headers.get("x-rate-limit-reset");
    const waitSec = reset
      ? Math.max(5, Number(reset) * 1000 - Date.now()) / 1000
      : 60;
    return { rateLimited: true, waitSec: Math.ceil(waitSec), body };
  }

  if (!res.ok) {
    const err = new Error(
      `X API HTTP ${res.status}: ${JSON.stringify(body).slice(0, 800)}`
    );
    err.status = res.status;
    err.body = body;
    throw err;
  }

  return { rateLimited: false, body };
}

const usersById = new Map();
const tweetsById = new Map();
let nextToken = null;
let pages = 0;
const started = new Date().toISOString();

console.error(`[fetch] query=${query}`);
console.error(`[fetch] sleep_ms=${sleepMs} max_pages=${maxPages}`);

while (pages < maxPages) {
  let result;
  try {
    result = await searchPage(nextToken);
  } catch (e) {
    if (e.status === 403 || e.status === 402 || e.status === 401) {
      console.error(
        "[fetch] Auth/plan error. Check Bearer token and that your X API plan includes Recent Search."
      );
    }
    throw e;
  }

  if (result.rateLimited) {
    const w = Math.min(900, Math.max(15, result.waitSec || 60));
    console.error(`[fetch] 429 rate limited, sleeping ${w}s…`);
    await sleep(w * 1000);
    continue;
  }

  const { body } = result;
  const data = body.data || [];
  const users = body.includes?.users || [];
  for (const u of users) usersById.set(u.id, u);

  for (const t of data) {
    if (String(t.id) === conversationId) continue; // root post
    tweetsById.set(t.id, t);
  }

  pages++;
  nextToken = body.meta?.next_token || null;
  console.error(
    `[fetch] page=${pages} batch=${data.length} unique=${tweetsById.size} next=${nextToken ? "yes" : "no"}`
  );

  if (!nextToken) break;
  await sleep(sleepMs);
}

/** Expand t.co links using entities.urls expanded_url / unwound_url */
function expandText(t) {
  let text = t.text || "";
  const urls = t.entities?.urls || [];
  // replace longer t.co first to avoid partial clobber
  const sorted = [...urls].sort(
    (a, b) => (b.url?.length || 0) - (a.url?.length || 0)
  );
  const expandedList = [];
  for (const u of sorted) {
    const full = u.unwound_url || u.expanded_url || u.url;
    if (u.url && full && text.includes(u.url)) {
      text = text.split(u.url).join(full);
    }
    if (full) expandedList.push(full);
  }
  return { text, urls: expandedList };
}

const replies = [];
for (const t of tweetsById.values()) {
  const u = usersById.get(t.author_id) || {};
  const { text, urls } = expandText(t);
  replies.push({
    id: String(t.id),
    username: u.username || null,
    name: u.name || null,
    text,
    urls,
    created_at: t.created_at || null,
    likes: t.public_metrics?.like_count ?? null,
    views: t.public_metrics?.impression_count ?? null,
    author_id: t.author_id || null,
    conversation_id: t.conversation_id || conversationId,
  });
}

// drop entries without username (shouldn't happen if expansions ok)
const clean = replies.filter((r) => r.id && r.username);
clean.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

mkdirSync("raw-data/x", { recursive: true });
const out = {
  conversation_id: conversationId,
  source_post: `https://x.com/tianyi/status/${conversationId}`,
  exported_at: new Date().toISOString(),
  method: "x-api-v2-search-recent",
  query,
  count: clean.length,
  pages,
  replies: clean,
};

writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
writeFileSync(
  STATE,
  JSON.stringify(
    {
      started,
      finished: out.exported_at,
      query,
      pages,
      count: clean.length,
      out: OUT,
    },
    null,
    2
  ) + "\n"
);

console.log(
  JSON.stringify(
    {
      ok: true,
      count: clean.length,
      pages,
      out: OUT,
      note: "Next: node scripts/import-replies-A.mjs && node scripts/build-archive.mjs && node scripts/enrich-github-repos.mjs && node scripts/build-archive.mjs",
    },
    null,
    2
  )
);
