# 限流与密钥决策（2026-08-03）

## 结论先讲

| 数据 | 能否仅靠放缓做完 | 是否需要你提供账号/Key | 说明 |
|------|------------------|------------------------|------|
| **GitHub 仓库元数据**（创建/推送/star/描述） | **能** | **否** | 本机 `gh` 已登录，REST 5000/小时；仓库数百个可一次或分批跑完 |
| **X 公开回复「尽量多」** | **能放缓，但不能保证 100%** | **否（现阶段）** | 平台内置搜索每次最多 10 条；可用 `max_id`/时间窗翻页，但高峰窗口会截断 |
| **X 公开回复「接近 100% A-raw」** | **不能可靠保证** | **是** | 访客 GraphQL 已 404；无鉴权全量 conversation 不可用 |
| **私信报名** | 不能 | 不能公开获取 | 永远不在公开档案 |

**本轮策略（标准、可复现、不自动刷新）：**

1. 以 **三层 SoT** 固化（见 `docs/archive-standard.md`）。  
2. GitHub 侧用 `gh` **一次 snapshot 做满**（可变指标带 `captured_at`）。  
3. X 侧用内置搜索 **尽力翻页入库**；覆盖率写入 `raw-data/x/crawl-state.json`。  
4. **不设自动更新**；你下次要更新时再开一轮新 snapshot。  
5. 若你明确要求「公开回复必须接近全量」，再请你提供下方 **方案 A/B/C 之一**。

---

## 为何 X 全量需要额外材料？

调研报告附录 D 的做法是：**已登录浏览器 → 拦截 X 内部 GraphQL `TweetDetail` → cursor 翻页**。  
本环境实测：

- 内置 `conversation_id` 搜索：**可用但每页 ≤10**  
- 公共 Bearer + guest token 调 SearchTimeline：**HTTP 404**（query id/路径失效）  
- 无 `auth_token`/`ct0`、无 X API 付费档时，**无法复现附录 D 级全量**

因此：

- **放缓翻页**：适合「尽量完整 + 可接受少量高峰漏检」  
- **要标准全量**：需要你侧导出或鉴权，而不是再降速硬刷

---

## 若你要 A-raw 接近全量：请提供其一

### 方案 A（最推荐，零长期密钥风险）

在你已登录 X 的环境中导出回复，交给仓库：

```text
raw-data/x/replies-import.jsonl
# 每行一个 JSON：
# {"id":"...","username":"...","name":"...","text":"...","created_at":"..."}
```

我（或你本地）执行：

```sh
node scripts/ingest-x-replies.mjs raw-data/x/replies-import.json   # 若是数组 JSON
node scripts/build-archive.mjs
node scripts/enrich-github-repos.mjs
node scripts/build-archive.mjs
```

### 方案 B — X API（当前选定）

详见 **[x-api-scheme-B.md](./x-api-scheme-B.md)**。

提供可调用的 **Bearer Token**（需 **Recent Search** 权限；Free 档往往不够）。  
写入本机 `.env` 的 `X_BEARER_TOKEN=`，**不要贴到聊天**。  
拉取：`node scripts/fetch-x-replies-api.mjs`，再走 import + build + GitHub enrich。

### 方案 C — 网页 Cookie（短期）

提供本机可用的 `auth_token` + `ct0`（可拉完即作废）。  
仅用于 GraphQL cursor 翻页；**不要**贴到聊天里可被日志长期保存的地方——可用本地文件路径告知。

---

## GitHub：不需要你再给 Key

当前：

```text
gh auth status  → logged in
core rate limit → 5000/hour
```

脚本：`scripts/enrich-github-repos.mjs`  
输出：`raw-data/github/repos-snapshot.json`  
字段：`created_at` / `pushed_at` / `stargazers_count` / `description` / `language` 等。

若将来 `gh` 掉登录：执行 `gh auth login` 即可，无需把 token 交给对话。

---

## 本 snapshot 不做的事

- 不自动定时刷新 star  
- 不把仓库 owner 自动写成报名者的 GitHub 账号  
- 不收录私信  
- 不把灌水回复强行变成 applicant（raw 可留，Layer 1 用意图启发式过滤）
