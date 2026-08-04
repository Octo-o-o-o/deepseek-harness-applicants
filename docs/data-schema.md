# 数据格式说明

当前 `schema_version` 为 `1.3.0`。JSON 是权威格式；Markdown 页面只是由同一份记录渲染出来的展示层。

## 版本说明

- **1.1+** 增加 `github_metrics` 快照（Stars、日期、语言、描述）。
- **1.2** 合并回复数据与离线页面。
- **1.3** 增加意图/身份置信度、项目角色/相关性；通过 `gh api` 增加深度 GitHub 元数据（**不 clone**）：`languages_top`、`readme_excerpt`、`latest_release`、`owner_type`、`fork` 等。

## `data/applicants.json`

根对象包含 `dataset`、`applicants`、`unresolved_submissions`。

### 开发者记录

| 字段 | 类型 | 含义 |
|---|---|---|
| `developer_id` | string | 稳定的活动内标识。初始档案使用 `x:<账号>`。 |
| `x_username` | string | X 账号，按来源原文记录，不带 `@`。 |
| `github_username` | string 或 null | 仅当来源显式映射时填写。 |
| `github_profile_url` | string 或 null | 与显式 GitHub 映射对应的主页 URL。 |
| `name` | string 或 null | 来源中给出的名字。 |
| `bio` | string 或 null | 个人主页表格中给出的简介。 |
| `background` | string 或 null | 来源中的简短背景，不是外部传记。 |
| `representative_projects` | array | 挂在这位开发者下的项目。 |
| `notes` | array | 身份或数据质量说明。 |
| `source` | object | 开发者记录的来源证明。 |

每个 `representative_projects` 条目包含 `name`、`github_url`、`description`、`category`、`source`。当来源显式标记仓库未解决时，条目还可能带 `status: "unverified"`。

可选的 `github_metrics`（schema ≥ 1.1.0）：

| 字段 | 类型 | 含义 |
|---|---|---|
| `status` | string | `ok` / `not_found` / `error` |
| `captured_at` | string | GitHub API 快照的 ISO 时间 |
| `stargazers_count` | number | 采集时的 Stars |
| `forks_count` | number | 采集时的 Fork 数 |
| `created_at` / `pushed_at` / `updated_at` | string | 仓库创建 / 最后推送 / 最后更新（ISO） |
| `language` | string 或 null | 主语言 |
| `description` | string 或 null | GitHub 侧描述 |
| `owner_login` | string | 仓库 owner 登录名（**不是**报名者身份证明） |
| `topics` | array | GitHub topics |
| `license` | string 或 null | SPDX id（如有） |
| `homepage` | string 或 null | 项目主页 |
| `owner_type` | string 或 null | `User` 或 `Organization` |
| `fork` | boolean | 是否为 Fork |
| `parent` | string 或 null | Fork 的父仓库 full_name |
| `size_kb` | number 或 null | GitHub 报告的仓库大小（KB），非本地 clone |
| `languages_top` | array 或 null | `[{language, bytes, pct}, …]`，来自 `/languages` |
| `latest_release` | object 或 null | `{tag_name, name, published_at, …}`（如有） |
| `readme_excerpt` | string 或 null | 经 Contents API 截断的 README 文本（不 clone） |
| `watchers_count` / `open_issues_count` | number 或 null | 额外仓库计数 |

### 展示层扩展字段（`prep-showcase` 写入，schema 1.3 兼容）

项目侧（`representative_projects[]` / `projects.json` / showcase）：

| 字段 | 含义 |
|---|---|
| `homepage` | 项目主页（优先 GitHub `homepage`，否则 README 启发式） |
| `homepage_source` | `github_field` / `readme_label` / `readme_md_link` / `readme_url` |
| `docs_url` | 文档站 URL（启发式） |
| `demo_urls` | Demo 链接数组（启发式，可空） |
| `description_source` | 简介来源：`github_description` / `readme_paragraph` / `source_or_existing` |

开发者侧：

| 字段 | 含义 |
|---|---|
| `github_profile` | GitHub User API 快照（`bio` / `website` / `company` / `location` / `twitter_username` / `avatar_url` / `followers`…） |
| `x_profile_url` | `https://x.com/<username>` |
| `bio` | 可由来源或 GitHub 公开 bio 填充 |

### 开发者置信度字段（schema ≥ 1.3.0）

| 字段 | 含义 |
|---|---|
| `intent` | `strong_application` / `application` / `profile_only` / `interest_only` / `noise_or_comment` / `bot` / `unknown` |
| `intent_confidence` | `high` / `medium` / `low` |
| `identity_confidence` | `explicit` / `mapped` / `unconfirmed` / `bot` |
| `identity_basis` | 身份填写依据（如 `github_id_in_reply`） |
| `application_excerpt` | 简短回复摘录 |

### 项目角色字段（schema ≥ 1.3.0）

| 字段 | 含义 |
|---|---|
| `project_role` | `likely_owner` / `org_repo` / `org_repo_submitter` / `self_reported_contributor` / `non_owner_link` / `fork` / `unknown` |
| `harness_relevance` | `high` / `medium` / `low_weak_tie` / `unclear` |
| `deepseek_native` | 由名称/描述/topics/README 得出的启发式布尔值 |

### 根级例外

`unresolved_submissions` 保留来源列出但无法安全挂到开发者记录上的仓库 URL。这些记录 `developer_id: null`、`status: "unverified"`。

## `data/projects.json`

辅助反查索引，不是权威关系模型。`projects` 数组中的字段：

| 字段 | 类型 | 含义 |
|---|---|---|
| `project_name` | string | 来源仓库标签，通常为 `owner/repository` |
| `author` | string | 活动内报名者引用，通常与 `developer_id` 相同；**不**断言仓库所有权 |
| `developer_id` | string | 指回 `applicants[].developer_id` |
| `github` | string | 来源 GitHub URL |
| `description` | string 或 null | 清洗后的来源摘录；null 表示没有描述 |
| `category` | string | 保守的来源推导分类 |
| `category_confidence` | string | `source_explicit` / `source_keyword` / `unclassified` |
| `source` | object | 本地来源证明 |

`unlinked_project_mentions` 存放叙事中出现但没有明确报名者对应关系的项目，**不**提升为开发者记录。

## 分类

受控词表刻意保持宽泛：`agent-harness`、`agent-orchestration`、`agent-client`、`agent-workspace`、`coding-agent`、`creative-tools`、`developer-tools`、`domain-application`、`education`、`infrastructure`、`memory-context`、`research-evaluation`、`research-tools`、`security-governance`、`skills`、`tooling-automation`、`other`、`unclassified`。

分类是分析辅助，不是对项目所有权或质量的断言。`unclassified` 比瞎猜更可取。

## null 与置信度

- `null` 表示本地来源没有给出该值。
- `unverified` 表示来源提到该条目但存在验证问题。
- `unlinked_project_mentions` 表示项目在来源中出现，但无法安全推断与开发者的关系。

AI 系统在回答问题时必须保留这些区分，不要凭空补值。
