# 脚本说明

本档案由冻结的原始证据经确定性的离线流水线构建。权威原始路径：

```text
raw-data/x/replies.json              X 回复（按 post id 去重）
raw-data/x/replies-import.json       API/浏览器导出的原始批数据（合并前）
raw-data/github/repos-snapshot.json  GitHub REST 快照 + 深度补全
data/applicants.json                 权威开发者记录
data/projects.json                   项目反查索引（派生）
developers/                          每位开发者一个渲染页面（派生）
exports/                             CSV 导出（派生）
showcase/data/                       前端 JSON 包（派生）
site/                                Cloudflare Pages 静态站（人类浏览）
```

## 标准流水线

一条命令跑完：

```sh
npm run refresh
```

等价于：

| 步骤 | 命令 | 网络 |
|------|------|------|
| 1. 从原始回复重建记录 | `npm run build` | 否 |
| 2. GitHub 基础指标（缓存感知） | `npm run enrich` | 仅未缓存仓库 |
| 3. GitHub 深度字段（语言/README/Release） | `npm run enrich:deep` | 仅未深度补全 |
| 4. 补全 + 置信度 + 定稿 | `npm run offline` | 否 |
| 5. 展示包 | `npm run prep-showcase` | 否 |
| 6. 校验 + 测试 | `npm run check` | 否 |

当前快照下步骤 2–3 因全部仓库已缓存，**不会产生任何 API 调用**；重复运行安全且幂等。

## 各脚本职责

### 构建 / 规范化

- `build-archive.mjs` — 标准 Layer 0 → Layer 1 → Layer 2 构建器（读 `raw-data/x/replies.json`、可选 GitHub 快照、冻结 Markdown；保留已知记录字段）。
- `import-replies-A.mjs` — 把解析后的附录 A 写入回复库。
- `ingest-x-replies.mjs` — 把 JSON/JSONL 批数据合并进 `raw-data/x/replies.json`（按 post id 去重）。
- `rebuild-from-sources.mjs` — 遗留的增量重建脚本（供喜欢直接改来源的贡献者使用）。

### X 抓取（消耗 API 额度）

- `fetch-x-replies-api.mjs` — 用 X API Recent Search 拉取对话回复（输出 `raw-data/x/replies-import.json`）。
  - **增量（推荐）**：`node scripts/fetch-x-replies-api.mjs --incremental`  
    从本地 `replies.json` 取 `max_id`，只请求更新推文（通常 1–3 页）。`import-replies-A.mjs` 按 id 合并，不丢旧数据。
  - **全量**：`node scripts/fetch-x-replies-api.mjs --full`（须显式确认；裸跑在已有档案时会拒绝，防止误扣费）。
  - 也可：`--since-id <id>` / `--start-time <ISO8601>`。
- `browser-export-x-replies.js` — 浏览器控制台导出助手，无需 API Key（见 `docs/export-x-replies-A.md`）。

### GitHub 补全

- `enrich-github-repos.mjs` — 用 `gh api` 为快照中缺失的仓库拉基础指标；**非破坏性**（保留不在 repo-list 中的证据条目）。
- `enrich-github-deep.mjs` — `gh api` 拉语言 / README 摘要 / 最新 Release / Fork 信息；带 `deep_enriched_at` 的跳过，除非 `--force`。
- `enrich-github-users.mjs` — `gh api users/{login}` 拉报名者显式 GitHub 账号的公开资料（bio / website / company / location…）→ `raw-data/github/users-snapshot.json`。
- `lib/project-enrich.mjs` — 离线：客观简介选择 + 主页/文档链接启发式（README + homepage 字段）。
- `merge-github-metrics.mjs` — 遗留助手（已被 `offline-enhance.mjs` 取代）。

### 离线处理

- `offline-complete.mjs` — 遗留回填（显式 GitHub ID 抽取、空描述/分类补全）。在已完成的快照上报告零改动；作为安全回填保留。
- `offline-enhance.mjs` — 意图/身份/角色置信度、深度指标挂接、分类页、异常清单。
- `offline-finalize.mjs` — 去重、项目索引、分析报告、排行榜、待确认清单、CSV 导出（含 `leaderboards.csv`）。
- `prep-showcase.mjs` — README 描述补全、`showcase/data/*` 包生成，并同步到 `site/data/`。
- `sync-site-data.mjs` — 仅复制 `showcase/data` → `site/data`（`npm run site:sync`）。

### 质量

- `validate-archive.mjs` — 跨层一致性校验（结构、枚举、数量、导出、展示包、页面）。
- `tests/archive.test.mjs` — 回归测试（`npm test`）。

## 原则

1. 不手改 `data/*` 而不更新来源层。
2. 绝不把 `repo_owner_hint` / `owner_login` 提升为 `github_username`。
3. 不静默刷新可变 GitHub 指标；刷新就是新快照。
4. 任何改动提交前先跑 `npm run check`。
