# 方法论与限制

## 冻结输入

初始档案只读取仓库中已有的以下文件：

- `deepseek-harness-内测回复开发者调研报告_utf8.md`：主要的结构化调研报告；
- `deepseek-harness-团建现场深度解说.md`：带引用回复和解读的上下文辅助报告。

第一份文件标明招募帖由田渊栋（Tianyi Cui）发布，活动快照日期为 2026-08-03。第二份文件仅作为上下文佐证，**不**用于凭空新增开发者记录。

规范化过程中没有使用网络访问、API 查询、爬虫、抓取、MCP 调用或外部检索。

## 规范化规则

1. 附录 A 的仓库行被解析为项目记录，并保留同一行的回复者 X 账号。
2. X 账号完全相同的行合并为一条开发者记录，多个 `representative_projects` 挂在同一记录下。
3. 附录 B 的个人 GitHub 主页作为开发者记录加入，项目列表为空（来源没有给这些行挂仓库 URL）。
4. 保留报告中显式给出的两处映射：`firstintentdev` → `firstintent/ccteam`、`xicilion` → `xicilion/boxsh`。
5. 仓库 owner 不被当作 GitHub 身份，除非报告显式给出映射。因此组织仓库仍与报名者关联，而不是"作者已验证"。
6. 描述做空白规范化、去掉 Markdown 转义和替换字符残留。截断的原文保持截断，不用外部知识补全。
7. 分类优先取报告章节的显式归类，否则用来源摘录中的保守关键词；无法确定的保持 `unclassified`。

## 计数对账

报告叙事称 380 条回复、368 个不同用户、292 个有 GitHub 作品。附录无法精确复现这些总数：

- 附录 A 得到 258 行仓库记录、223 个不同 X 账号；
- 附录 B 得到 21 行个人主页记录，与附录 A 的 X 账号无重叠；
- 加上上述两处显式叙事映射，得到 246 位开发者、260 个关联项目；
- 另有 11 处叙事中提到的项目无法安全对应到报名者，保留在 `unlinked_project_mentions`；
- 报告列出 5 个 404 仓库，全部保留在 `unresolved_submissions`，仓库 owner 文本不用于作者映射。

报告给出的总数保留在 `data/applicants.json` 的 `reported_source_counts` 中；机器分析应使用实际计算出的 `normalized_counts`。

## GitHub 指标快照（schema ≥ 1.1.0）

可变指标（Stars、Fork、语言、`created_at`、`pushed_at`）存放在每个项目的 `github_metrics` 对象中，并带显式 `captured_at`。它们来自 GitHub REST API（`gh api`）的**版本化快照**，不是实时值。刷新方式：`npm run enrich` + `npm run enrich:deep`，再跑 `npm run offline`。

原始报告还提到 17 位只提供了 GitHub ID（无链接）的报名者。只有在后续 X 回复或其他来源把身份关系变得显式时才会部分恢复，否则保持未收录。

## X 公开回复抓取限制

详见 [archive-standard.md](./archive-standard.md) 与 [credentials-decision.md](./credentials-decision.md)。

内置 X 搜索工具每次查询最多返回 10 条。要完整重抓约 900 条对话回复，需要：

1. 分页窗口 / `max_id` 采集到 `raw-data/x/replies.json`（慢；高峰窗口仍可能截断）；或
2. 带鉴权的 X GraphQL / API 导出（与调研报告附录 D 相同做法）——**接近 100% A-raw 所必需**。

本环境中访客 GraphQL 搜索实测返回 HTTP 404。在完整回复导出入库之前，规范化后的开发者数会低于原帖的实时回复计数。

GitHub 指标在 `gh auth status` 已登录时**不需要**额外的用户密钥。

## 解读边界

本档案记录的是某一条招募帖中报告的内容。它不构成项目所有权、背书、入选、验收、质量或与 DeepSeek 关联的证明。某个项目出现在档案中，只表示本地来源把该 URL 与某条回复关联起来，或在该活动的报告中提到过它。
