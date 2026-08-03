# 展示数据包

时点快照：`2026-08-03-manual`  
生成时间：见 `data/stats.json` → `prepared_at`

## 前端 / 演示用文件

| 文件 | 用途 |
|------|------|
| [data/stats.json](./data/stats.json) | KPI 卡片、图表、剩余缺口 |
| [data/featured-projects.json](./data/featured-projects.json) | Hero / 精选网格（约 80 个） |
| [data/projects.json](./data/projects.json) | 全量项目目录（筛选用） |
| [data/developers.json](./data/developers.json) | 开发者列表 + 摘录 |

权威数据源仍是 `../data/applicants.json`。这些文件是**派生视图**，只用于展示。

运行 `npm run prep-showcase` 或 `npm run site:sync` 会同步到 [`../site/data/`](../site/data/)（Cloudflare Pages 静态站）。

## 展示站区块（已实现于 site/）

1. Hero KPI（`stats.totals`）
2. 赛道 / 语言图表（`stats.category_stats` / `language_stats`）
3. 精选项目网格
4. DeepSeek-native 筛选（`deepseek_native: true`）
5. 开发者目录（带意图徽章）
6. 页脚免责声明（`stats.disclaimer`）
7. 档案更新日期（见 `site/assets/app.js` 中 `DISPLAY_UPDATED_AT`）

## 诚实的剩余缺口

见 `stats.residual_gaps`——缺失的 GitHub 身份**不要**编造。
