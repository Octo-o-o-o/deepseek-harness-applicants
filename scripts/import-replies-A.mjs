#!/usr/bin/env node
/**
 * Import scheme-A export into raw-data/x/replies.json
 *
 * Accepts:
 *   raw-data/x/replies-import.json   — array OR { replies: [...] }
 *   raw-data/x/replies-import.jsonl  — one JSON object per line
 *   CLI path: node scripts/import-replies-A.mjs path/to/file
 */
import { readFileSync, writeFileSync, existsSync } from "fs";

const OUT = "raw-data/x/replies.json";
const candidates = process.argv[2]
  ? [process.argv[2]]
  : [
      "raw-data/x/replies-import.json",
      "raw-data/x/replies-import.jsonl",
      "raw-data/x/deepseek-harness-replies.json",
    ];

const path = candidates.find((p) => existsSync(p));
if (!path) {
  console.error(
    "No import file found. Put export at raw-data/x/replies-import.json (or pass path)."
  );
  console.error("See docs/export-x-replies-A.md");
  process.exit(1);
}

const raw = readFileSync(path, "utf8");
let items = [];
if (path.endsWith(".jsonl")) {
  items = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
} else {
  const j = JSON.parse(raw);
  if (Array.isArray(j)) items = j;
  else if (Array.isArray(j.replies)) items = j.replies;
  else if (j.replies && typeof j.replies === "object" && !Array.isArray(j.replies)) {
    // already map form
    items = Object.values(j.replies);
  } else {
    console.error("Unrecognized JSON shape. Expect array or { replies: [] }");
    process.exit(1);
  }
}

const store = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : {
      conversation_id: "2083519855203078320",
      source_post: "https://x.com/tianyi/status/2083519855203078320",
      replies: {},
    };

let added = 0;
let updated = 0;
for (const r of items) {
  const id = String(r.id || r.id_str || "").trim();
  const username = String(r.username || r.screen_name || "")
    .replace(/^@/, "")
    .trim();
  const text = r.text || r.full_text || "";
  if (!id || !username) continue;
  const prev = store.replies[id];
  if (!prev) added++;
  else updated++;
  store.replies[id] = {
    ...prev,
    id,
    username,
    name: r.name || prev?.name || null,
    text: text || prev?.text || "",
    created_at: r.created_at || prev?.created_at || null,
    likes: r.likes ?? r.favorite_count ?? prev?.likes ?? null,
    views: r.views ?? prev?.views ?? null,
    source_import: path,
  };
}

store.count = Object.keys(store.replies).length;
store.updated_at = new Date().toISOString();
store.last_import = {
  path,
  imported_at: store.updated_at,
  batch_size: items.length,
  added,
  updated,
  total: store.count,
};

writeFileSync(OUT, JSON.stringify(store, null, 2) + "\n");
// legacy mirror
writeFileSync("raw-data/x-replies.json", JSON.stringify(store, null, 2) + "\n");

console.log(JSON.stringify(store.last_import, null, 2));
console.log("Next: node scripts/build-archive.mjs && node scripts/enrich-github-repos.mjs && node scripts/build-archive.mjs");
