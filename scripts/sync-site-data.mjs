#!/usr/bin/env node
/**
 * 将 showcase/data 同步到 site/data（Cloudflare Pages 静态站）。
 * 不重新计算档案；仅复制派生 JSON。
 */
import { cpSync, mkdirSync, existsSync, readdirSync } from "fs";
import { join } from "path";

const src = "showcase/data";
const dest = "site/data";

if (!existsSync(src)) {
  console.error("missing showcase/data — run: npm run prep-showcase");
  process.exit(1);
}

mkdirSync(dest, { recursive: true });
const files = readdirSync(src).filter((f) => f.endsWith(".json"));
if (!files.length) {
  console.error("showcase/data has no .json files");
  process.exit(1);
}
for (const f of files) {
  cpSync(join(src, f), join(dest, f));
  console.log(`copied ${f}`);
}
console.log(`synced ${files.length} files → ${dest}`);
