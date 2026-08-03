#!/usr/bin/env node
/**
 * Merge reply objects into raw-data/x-replies.json (dedupe by post id).
 * Usage: node scripts/ingest-x-replies.mjs < replies-batch.json
 * Or:    node scripts/ingest-x-replies.mjs path/to/batch.json
 *
 * Reply shape:
 * { id, username, name, text, created_at, likes, views, urls[] }
 */
import { readFileSync, writeFileSync, existsSync } from "fs";

const OUT = "raw-data/x-replies.json";
const path = process.argv[2];
const input = path
  ? readFileSync(path, "utf8")
  : readFileSync(0, "utf8");

const batch = JSON.parse(input);
const items = Array.isArray(batch) ? batch : batch.replies || [];

const store = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : {
      conversation_id: "2083519855203078320",
      source_post: "https://x.com/tianyi/status/2083519855203078320",
      replies: {},
    };

let added = 0;
for (const r of items) {
  if (!r?.id) continue;
  const id = String(r.id);
  if (!store.replies[id]) added++;
  store.replies[id] = {
    ...store.replies[id],
    ...r,
    id,
    username: r.username?.replace(/^@/, "") || store.replies[id]?.username,
  };
}
store.updated_at = new Date().toISOString();
store.count = Object.keys(store.replies).length;
writeFileSync(OUT, JSON.stringify(store, null, 2));
console.log(JSON.stringify({ added, total: store.count }));
