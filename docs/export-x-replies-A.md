# 方案 A：导出 X 回复 JSON（推荐）

目标：在你**已登录 X** 的浏览器里，把招募帖 conversation 的公开回复尽量全量导出，交给本仓库做一次 snapshot 导入。  
**不需要** X 开发者账号，**不需要**把 Cookie/密码发给对话。

主帖：

```text
https://x.com/tianyi/status/2083519855203078320
conversation_id = 2083519855203078320
```

---

## 1. 期望文件格式

任选一种放到仓库：

### 推荐：JSON 数组

路径建议：

```text
raw-data/x/replies-import.json
```

内容：

```json
[
  {
    "id": "2083523723554967664",
    "username": "zhongxingyuyes",
    "name": "xiaoyu",
    "text": "https://github.com/KunAgent/Kun 携带kun前来报名🫡",
    "created_at": "2026-08-01T12:02:20.000Z"
  }
]
```

### 或：JSONL（每行一条）

```text
raw-data/x/replies-import.jsonl
```

```jsonl
{"id":"2083523723554967664","username":"zhongxingyuyes","name":"xiaoyu","text":"...","created_at":"2026-08-01T12:02:20.000Z"}
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `id` | 是 | 推文 snowflake id（字符串） |
| `username` | 是 | 不含 `@` |
| `text` | 是 | 完整正文（尽量含 note_tweet 长文） |
| `name` | 否 | 显示名 |
| `created_at` | 否 | ISO8601 |
| `likes` / `views` | 否 | 可忽略 |

只要 **id + username + text** 齐，就能重建申请人与 GitHub 链接。

---

## 2. 导出方法（选一种）

### 方法 1：浏览器控制台脚本（最省事）

1. 用**已登录**的 Chrome/Edge/Safari 打开主帖：  
   https://x.com/tianyi/status/2083519855203078320  
2. 打开开发者工具 → **Console**。  
3. 粘贴并运行仓库内脚本全文：  
   [`scripts/browser-export-x-replies.js`](../scripts/browser-export-x-replies.js)  
4. 脚本会尝试拦截/翻页拉取回复，完成后自动 **download** 一个  
   `deepseek-harness-replies-YYYYMMDD.json`。  
5. 把该文件复制/改名为：  
   `raw-data/x/replies-import.json`

若脚本因 X 前端 query id 变更失败，改用方法 2。

### 方法 2：与调研报告附录 D 相同（最稳）

在已登录页注入脚本，拦截 GraphQL `TweetDetail`，按 cursor 翻页，直到 cursor 为空。  
导出时保证每条含：`id / username / text / created_at`。

### 方法 3：你已有导出

若已有表格/CSV/其他 JSON，至少映射到上述字段后放入  
`raw-data/x/replies-import.json`。

---

## 3. 交给我之后我会做什么

你把文件放进仓库并告诉我「已放好」后，我会执行：

```sh
node scripts/import-replies-A.mjs
node scripts/build-archive.mjs
node scripts/enrich-github-repos.mjs
node scripts/build-archive.mjs
```

产出：

- 合并进 `raw-data/x/replies.json`
- 重建 `data/applicants.json` / `data/projects.json`
- 补全新仓库的 `github_metrics`（stars / created / pushed / description）
- 再生 `developers/*.md`

**不设自动更新**；这是一次性 snapshot。

---

## 4. 安全

- 不要把 `auth_token` / `ct0` / 密码贴到聊天。  
- 导出文件里只有公开回复文本即可。  
- 导入完成后，若担心隐私，可自行删除本机下载的原始 JSON（仓库内 `replies-import.json` 是否保留由你决定）。
