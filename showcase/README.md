# 展示数据包

时点快照：`2026-08-03-manual`  
生成时间：2026-08-04T15:49:30.951Z

## 前端 / 演示用文件

| 文件 | 用途 |
|------|------|
| [data/stats.json](./data/stats.json) | KPI 卡片、图表、剩余缺口 |
| [data/featured-projects.json](./data/featured-projects.json) | Hero / 精选网格（约 80 个） |
| [data/projects.json](./data/projects.json) | 全量项目目录（含 homepage / docs / README 摘录） |
| [data/developers.json](./data/developers.json) | 开发者列表 + 摘录 + GitHub 公开资料（website/bio） |

权威数据源仍是 `../data/applicants.json`。这些文件是**派生视图**，只用于展示。

运行 `npm run prep-showcase` 或 `npm run site:sync` 会同步到 [`../site/data/`](../site/data/)（Cloudflare Pages 静态站）。

## 丰富字段说明

- **项目简介**：优先 GitHub repository description，其次 README 首段启发式，再次报名原文
- **项目主页 / 文档**：GitHub `homepage` 字段 + README 标签/链接抽取（非人工核验）
- **开发者 website/bio**：来自 GitHub User API 公开资料快照（`raw-data/github/users-snapshot.json`）

## 展示站区块（已实现于 site/）

1. Hero KPI（`stats.totals`，含主页覆盖等）
2. 赛道 / 语言图表
3. 精选项目网格（主页徽章）
4. DeepSeek-native / 有主页筛选
5. 开发者目录（website、bio、公司/地区）
6. 项目详情：官网、文档、Topics、README 摘录
7. 页脚免责声明 + 档案更新日期
