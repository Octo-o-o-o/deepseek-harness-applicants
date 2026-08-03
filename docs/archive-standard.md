# Archive Standard (v1)

目标：一次性做完整、可复现、可审计的「内测报名档案」。**不自动刷新**；需要再更新时人工发起新一轮 snapshot。

## 权威分层（SoT）

```text
Layer 0  raw-data/                 原始证据（只增不改语义）
         ├─ x/source-post.json     招募主帖元数据
         ├─ x/replies.json         回复全文（按 post id）
         ├─ x/crawl-state.json     翻页游标 / 覆盖率
         ├─ github/repos-snapshot.json
         └─ frozen reports（仓库根 Markdown）

Layer 1  data/applicants.json      规范化开发者档案（canonical）
         data/projects.json        项目反查索引

Layer 2  developers/*.md           人类可读渲染（可由脚本再生）
```

规则：

1. **只从 Layer 0 生成 Layer 1**；禁止手改 Layer 1 却不回写来源。
2. **X handle 以回复作者为准**；合并仅当 handle 完全相同。
3. **`github_username` 仅当回复/附录显式给出**；仓库 owner ≠ 报名身份。
4. **可变指标只进 `github_metrics`**，且必须带 `captured_at`。
5. 无法安全挂人的项目进 `unlinked_project_mentions`；404 进 `unresolved_submissions`。

## 完整度定义

| 级别 | 含义 |
|------|------|
| A-raw | 主帖 conversation 下公开回复尽可能全量入库（含灌水） |
| B-applicant | 从回复中识别「报名意图」记录（含 GH id / 仓库 / 明确报名语） |
| C-project | 每个挂接仓库有 GitHub 快照：创建时间、最后 push、stars、描述 |
| D-identity | 尽量填充显式 GitHub 账号；缺失保持 null |

本仓库目标：**A 尽量满 + B/C 标准满 + D 不猜测**。

## 限流与密钥

| 数据源 | 现状 | 可否放缓完成 | 是否需要你提供密钥 |
|--------|------|--------------|-------------------|
| GitHub REST (`gh`) | 已登录，5000/小时 | **可以放缓**，无需额外 Key | 否（除非换机器/掉登录） |
| 平台内置 X 搜索 | 每查询最多 10 条 | **可以放缓翻页**，耗时长、高峰窗可能漏 | 否，但是**软上限** |
| X 官方 API / 网页 GraphQL 全量 | 访客接口已 404 | 一次拉全 conversation | **是**（见下） |

### 何时需要你提供账号/Key

仅当要求 **A-raw ≈ 公开回复 100%** 且内置搜索翻页仍有系统性空洞时：

1. **推荐**：你用已登录浏览器按调研报告附录 D 导出全部回复 JSON/JSONL  
   字段：`id, username, name, text, created_at`（可选 likes/views）  
2. **或**：X API Bearer（能 `conversation_id` 搜索并翻页的档位）  
3. **或**：可用的网页 Cookie（`auth_token` + `ct0`），仅用于本机 GraphQL 翻页，用完可作废  

**GitHub 不需要额外 Token**（当前 `gh` 已足够）。

## 单次 snapshot 流程（人工触发）

```sh
# 1. 补全 / 合并 X 原始回复 → raw-data/x/replies.json
# 2. 重建规范化档案
node scripts/build-archive.mjs
# 3. 拉取缺失仓库 metrics（已缓存则跳过）
node scripts/enrich-github-repos.mjs
node scripts/build-archive.mjs
```

完成后冻结：`dataset.snapshot_id` + 各层 `captured_at`。下一轮更新 = 新 snapshot，不覆盖历史 raw（可并列目录）。
