# 方案 B：X 官方 API 拉取回复

你已选择 **B**。本页说明：申请什么、放哪里、拉完后怎么入库。  
**Token 不要贴到聊天**；放到本机 `.env` 即可。

主帖 conversation：

```text
2083519855203078320
https://x.com/tianyi/status/2083519855203078320
```

发帖时间约 **2026-08-01**，当前在 **7 天内** → 优先用 **Recent Search**（不必 Full Archive）。

---

## 1. 你要申请什么

1. 打开 [X Developer Portal](https://developer.x.com/)  
2. 用你的 X 账号登录，完成开发者申请（用途可写：  
   *「Archive public replies to one research post for a static open-source applicant catalog; no redistribution of PII beyond public tweet text.」*）  
3. 创建 **Project + App**  
4. 在 App → **Keys and tokens** 生成：  
   - **Bearer Token**（App-Only）——本仓库脚本默认只要这个  

### 套餐注意（重要）

| 能力 | Free | Basic / 更高 |
|------|------|----------------|
| `GET /2/tweets/search/recent` | 往往**没有**或配额极低 | **需要** |
| `conversation_id:` 查询 | 依赖 Search 权限 | 同上 |
| 每页条数 | — | 最多 **100**/次，可 `next_token` 翻页 |

- **只开 Free 且没有 Recent Search**：方案 B 跑不起来，只能回 A/C 或升级套餐。  
- 帖子若超过 7 天：需要 **Full Archive Search**（更高档），当前帖子一般还在 7 天窗口内。  

申请通过后，在 Portal 里确认 App 具备：

```text
Search Tweets → Recent search  (Read)
```

---

## 2. 密钥怎么给我（安全）

**推荐：只放本机，不进 git、不贴聊天。**

在仓库根目录创建 `.env`（已在 `.gitignore`）：

```bash
# 仓库根目录 .env
X_BEARER_TOKEN=你的BearerToken整串
```

也可：

```bash
export X_BEARER_TOKEN='你的BearerToken整串'
```

然后告诉我一句：**「B 的 Bearer 已写入 .env」**（或已 export）。  
**不要**把 Token 原文发到对话里。

若你坚持用聊天交付：发完后请立刻在 Portal **Regenerate** 作废旧 Token。

---

## 3. 拉取命令（你或我执行）

```bash
cd /path/to/deepseek-harness-applicants

# ★ 推荐：增量（只拉本地档案 max_id 之后的新回复；通常 1–3 页）
node scripts/fetch-x-replies-api.mjs --incremental

# 显式指定水位（二选一或并用）
# node scripts/fetch-x-replies-api.mjs --since-id 2084142506116296753
# node scripts/fetch-x-replies-api.mjs --start-time 2026-08-03T05:01:09.000Z

# 全量（贵：会把 7 天窗口内整帖匹配结果再扫一遍；须显式 --full）
# node scripts/fetch-x-replies-api.mjs --full

# 合并进 Layer0 + 重建档案 + GitHub metrics
node scripts/import-replies-A.mjs
node scripts/build-archive.mjs
node scripts/enrich-github-repos.mjs
node scripts/build-archive.mjs
```

脚本行为：

- 查询：`conversation_id:2083519855203078320 -is:retweet`（可调）  
- **增量**（`--incremental` / `--since-id` / `--start-time`）：  
  - 从 `raw-data/x/replies.json`（优先）或 `replies-import.json` 读本地最大 tweet id  
  - 请求参数带 `since_id` / `start_time`，只拉更新的推文  
  - `replies-import.json` 写的是 **DELTA 批次**（仅新回复）；`import-replies-A.mjs` 按 id 合并进 `replies.json`，旧数据不丢  
- **全量**（`--full`，或本地尚无档案时的首次拉取）：分页直到没有 `next_token`  
- 本地已有档案时，**裸跑**（不带 `--incremental` / `--full`）会 **exit 2** 并提示，避免误全量扣费  
- 请求间隔默认 ~1.2s，降低限流  
- 跳过主帖自身  

限流时脚本会 **sleep 后重试**；若 402/403，多半是套餐不含 Search 或 credits 用尽。

---

## 4. 拉完后的验收

| 检查 | 期望 |
|------|------|
| `replies-import.json` 的 `count` | 数百级（公开回复；≠ 页面上 900+ 含嵌套/噪声的展示数） |
| `data/applicants.json` developers | 较当前 334 明显上升或稳定在更高水位 |
| 项目 `github_metrics` | 新建仓补齐 stars / created / pushed |

页面「925 回复」通常 **大于** API 去重后的有效顶层+子回复集合，属正常。

---

## 5. 用完是否撤销 Token

- 一次性档案：建议在 Portal **Regenerate Bearer**，旧串失效。  
- 本仓库 **不自动刷新**；下次更新你再开新 snapshot 并可选换新 Token。
