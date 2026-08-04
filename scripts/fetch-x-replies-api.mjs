#!/usr/bin/env node
/**
 * Scheme B: fetch conversation replies via X API v2 Recent Search.
 *
 * Auth: X_BEARER_TOKEN env var, or .env in repo root (KEY=VALUE lines).
 *
 * Output: raw-data/x/replies-import.json
 *   - Full mode: entire conversation match set (expensive; avoid re-runs)
 *   - Incremental mode: only tweets newer than local max id / start_time
 *
 * Usage:
 *   # Incremental (recommended when archive already has replies)
 *   node scripts/fetch-x-replies-api.mjs --incremental
 *
 *   # Explicit floor
 *   node scripts/fetch-x-replies-api.mjs --since-id 2084142506116296753
 *   node scripts/fetch-x-replies-api.mjs --start-time 2026-08-03T05:01:09.000Z
 *
 *   # Full re-fetch (costs ~all matching tweets in the 7-day window)
 *   node scripts/fetch-x-replies-api.mjs --full
 *   node scripts/fetch-x-replies-api.mjs --conversation 2083519855203078320
 *
 * Next:
 *   node scripts/import-replies-A.mjs
 *   node scripts/build-archive.mjs
 *   …
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { resolve } from "path";

const CONVERSATION_DEFAULT = "2083519855203078320";
const OUT = "raw-data/x/replies-import.json";
const STATE = "raw-data/x/api-fetch-state.json";
const MERGED = "raw-data/x/replies.json";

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
  if (i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) {
    return process.argv[i + 1];
  }
  return fallback;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

/**
 * Walk local Layer-0 stores and return { maxId, maxCreatedAt, sources, count }.
 * IDs are snowflake strings; compare as BigInt. Count is unique ids across files.
 */
function inspectLocalReplies() {
  let maxId = null;
  let maxCreatedAt = null;
  const seen = new Set();
  const sources = [];

  function consider(id, createdAt, source) {
    if (!id) return;
    const sid = String(id);
    if (!/^\d+$/.test(sid)) return;
    const isNew = !seen.has(sid);
    if (isNew) seen.add(sid);
    if (maxId === null || BigInt(sid) > BigInt(maxId)) {
      maxId = sid;
      if (!sources.includes(source)) sources.push(source);
    }
    if (createdAt) {
      if (!maxCreatedAt || createdAt > maxCreatedAt) maxCreatedAt = createdAt;
    }
  }

  if (existsSync(MERGED)) {
    try {
      const j = JSON.parse(readFileSync(MERGED, "utf8"));
      const map = j.replies && typeof j.replies === "object" ? j.replies : {};
      if (Array.isArray(map)) {
        for (const r of map) consider(r.id, r.created_at, MERGED);
      } else {
        for (const [id, r] of Object.entries(map)) {
          consider(id || r?.id, r?.created_at, MERGED);
        }
      }
    } catch (e) {
      console.error(`[fetch] warn: failed to read ${MERGED}: ${e.message}`);
    }
  }

  if (existsSync(OUT)) {
    try {
      const j = JSON.parse(readFileSync(OUT, "utf8"));
      const list = Array.isArray(j.replies) ? j.replies : [];
      for (const r of list) consider(r.id, r.created_at, OUT);
    } catch (e) {
      console.error(`[fetch] warn: failed to read ${OUT}: ${e.message}`);
    }
  }

  return { maxId, maxCreatedAt, count: seen.size, sources };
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
const wantIncremental = hasFlag("--incremental") || hasFlag("-i");
const wantFull = hasFlag("--full");
const sinceIdArg = arg("--since-id", null);
const startTimeArg = arg("--start-time", null);
const untilIdArg = arg("--until-id", null);
const endTimeArg = arg("--end-time", null);
// Exclude retweets of replies; keep replies & quote replies in thread
const query =
  arg("--query", null) ||
  `conversation_id:${conversationId} -is:retweet`;

if (wantIncremental && wantFull) {
  console.error("[fetch] --incremental and --full are mutually exclusive");
  process.exit(1);
}

const local = inspectLocalReplies();
let mode = "full";
let sinceId = sinceIdArg;
let startTime = startTimeArg;

if (wantIncremental || (!wantFull && (sinceIdArg || startTimeArg))) {
  mode = "incremental";
}

if (wantIncremental) {
  if (!sinceId && local.maxId) {
    sinceId = local.maxId;
  }
  if (!sinceId && !startTime) {
    console.error(
      "[fetch] --incremental needs a local max id or --since-id / --start-time.\n" +
        `  Checked ${MERGED} and ${OUT}; found ${local.count} local replies.\n` +
        "  If this is the first fetch, run without --incremental (full)."
    );
    process.exit(1);
  }
}

// Safety: bare invocation with existing archive defaults to incremental notice
if (!wantIncremental && !wantFull && !sinceIdArg && !startTimeArg && local.maxId) {
  console.error(
    `[fetch] Local archive has ${local.count} replies (max_id=${local.maxId}).\n` +
      "  Bare run is FULL re-fetch and will re-bill the whole conversation window.\n" +
      "  Prefer:  node scripts/fetch-x-replies-api.mjs --incremental\n" +
      "  Or pass: --full   to confirm an intentional full pull."
  );
  process.exit(2);
}

if (mode === "full" && !wantFull && !local.maxId) {
  // First-time full pull: ok
  mode = "full";
}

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
  // X API v2 Recent Search request params (not query operators)
  if (sinceId) params.set("since_id", String(sinceId));
  if (untilIdArg) params.set("until_id", String(untilIdArg));
  if (startTime) params.set("start_time", startTime);
  if (endTimeArg) params.set("end_time", endTimeArg);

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

console.error(`[fetch] mode=${mode}`);
console.error(`[fetch] query=${query}`);
if (sinceId) console.error(`[fetch] since_id=${sinceId}`);
if (startTime) console.error(`[fetch] start_time=${startTime}`);
if (untilIdArg) console.error(`[fetch] until_id=${untilIdArg}`);
if (endTimeArg) console.error(`[fetch] end_time=${endTimeArg}`);
if (local.maxId) {
  console.error(
    `[fetch] local_baseline count=${local.count} max_id=${local.maxId} max_created_at=${local.maxCreatedAt || "n/a"}`
  );
}
console.error(`[fetch] sleep_ms=${sleepMs} max_pages=${maxPages}`);

while (pages < maxPages) {
  let result;
  try {
    result = await searchPage(nextToken);
  } catch (e) {
    if (e.status === 403 || e.status === 402 || e.status === 401) {
      console.error(
        "[fetch] Auth/plan error. Check Bearer token and that your X API plan includes Recent Search / has credits."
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

// Filter defensive: since_id should already exclude, but keep strict >
let batch = clean;
if (sinceId) {
  const floor = BigInt(sinceId);
  batch = clean.filter((r) => {
    try {
      return BigInt(r.id) > floor;
    } catch {
      return true;
    }
  });
}

mkdirSync("raw-data/x", { recursive: true });
const out = {
  conversation_id: conversationId,
  source_post: `https://x.com/tianyi/status/${conversationId}`,
  exported_at: new Date().toISOString(),
  method:
    mode === "incremental"
      ? "x-api-v2-search-recent-incremental"
      : "x-api-v2-search-recent",
  mode,
  query,
  since_id: sinceId || null,
  start_time: startTime || null,
  until_id: untilIdArg || null,
  end_time: endTimeArg || null,
  local_baseline: local.maxId
    ? {
        count: local.count,
        max_id: local.maxId,
        max_created_at: local.maxCreatedAt,
      }
    : null,
  count: batch.length,
  pages,
  replies: batch,
  note:
    mode === "incremental"
      ? "This file is a DELTA batch (new replies only). import-replies-A.mjs merges by id into raw-data/x/replies.json."
      : "This file is a FULL search result for the query window.",
};

writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
writeFileSync(
  STATE,
  JSON.stringify(
    {
      started,
      finished: out.exported_at,
      mode,
      query,
      since_id: sinceId || null,
      start_time: startTime || null,
      pages,
      count: batch.length,
      local_max_id_before: local.maxId,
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
      mode,
      count: batch.length,
      pages,
      since_id: sinceId || null,
      start_time: startTime || null,
      local_max_id_before: local.maxId,
      out: OUT,
      note:
        mode === "incremental"
          ? "Next: node scripts/import-replies-A.mjs && node scripts/build-archive.mjs && node scripts/enrich-github-repos.mjs && node scripts/build-archive.mjs"
          : "Full pull finished. Prefer --incremental for future updates.",
    },
    null,
    2
  )
);
