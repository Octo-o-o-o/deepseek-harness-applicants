# 机器可读数据

先读 `applicants.json`：它的 `applicants` 数组是权威的开发者中心数据集。每位开发者拥有自己的 `representative_projects`；项目索引是刻意放在次要位置的。

`projects.json` 支持按项目名或分类反查。任何作者声明前，都必须先顺着 `developer_id` 回到 `applicants.json` 核实。`unlinked_project_mentions` 和 `unresolved_submissions` 用于保留不确定性，而不是猜答案。

每个项目可能带 `github_metrics`（schema ≥ 1.1.0）：Stars、`created_at`、`pushed_at`、语言，以及采集时的 GitHub 描述。用 `npm run enrich` 刷新。

详细格式见 [docs/data-schema.md](../docs/data-schema.md)，方法论见 [docs/methodology.md](../docs/methodology.md)。
