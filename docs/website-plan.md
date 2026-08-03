# 网站结构计划（仅规划，不含前端实现）

> 目标：把 `data/` 与 `showcase/data/` 中已就绪的档案数据，变成一个对中国大陆用户友好、能同时服务“报名者找自己”和“Harness 开发者找项目”两个场景的静态网站。
>
> 本文只给信息架构与页面结构；不涉及具体 UI 设计稿或前端代码。

## 1. 产品目标与原则

### 目标用户

| 用户 | 核心诉求 | 关键任务 |
|---|---|---|
| 报名者本人 | 在公开档案里看到自己，确认信息准确 | 找到自己的开发者页；核对 GitHub 身份与项目；知道档案标注了哪些“未确认” |
| Harness 生态开发者 | 快速找到值得学习的项目 | 按 Stars/活跃度/赛道筛选；看项目详情（简介、语言、时间、相关性） |
| 研究者 / 数据分析者 | 可复现、可引用的数据集 | 下载 JSON/CSV；理解字段口径与置信度 |
| DeepSeek / 活动组织方 | 了解生态全景 | 看生态报告、分类分布、DeepSeek-native 列表 |

### 设计原则

1. **诚实优先**：身份未确认、仓库 404、快照时间都要可见；绝不把 repo owner 渲染成报名者 GitHub。
2. **静态优先**：数据是时点快照，网站不需要后端和数据库；构建时生成 HTML/JSON，部署到任何静态托管。
3. **中文优先**：界面文案中文；代码/数据标识（分类、角色枚举）保留英文原值，展示时可加中文标签。
4. **三秒找到项目**：首页必须有排行榜入口和分类入口，详情页字段按“判断要不要学”的优先级排序。

## 2. 信息架构

```text
首页
├── 排行榜页（总榜 / 分赛道榜）
├── 分类页（18 个赛道，每个一个列表页）
├── 项目详情页
├── 开发者目录页 / 开发者详情页
├── 生态分析页（报告摘要 + 图表）
├── 待确认清单页（人工维护入口）
└── 关于页（方法、口径、免责声明、贡献方式）
```

### URL 设计（建议）

```text
/                         首页
/leaderboard              总榜（Stars 排序，默认）
/leaderboard?cat=skills   分赛道榜
/categories               分类索引
/categories/skills        某个赛道的完整列表
/projects/owner/repo      项目详情
/developers               开发者目录
/developers/x-<username>  开发者详情
/analysis                 生态分析
/review                   待确认清单
/about                    关于 / 方法论
```

全部为静态路径；筛选参数只做客户端过滤或预生成组合页。

## 3. 页面结构

### 3.1 首页

区块（自上而下）：

1. **顶部栏**：Logo、导航（排行榜 / 分类 / 开发者 / 分析 / 关于）、快照时间标签。
2. **Hero + 免责声明**：一句话说明“DeepSeek Harness 内测报名者社区档案（非官方）”；副标题说明快照时间。
3. **KPI 条**（来自 `showcase/data/stats.json`）：开发者 769 / 项目 712 / 显式 GitHub 608 / Stars 合计。
4. **总榜 Top 10**：与 README 的 Top 10 一致；每行显示排名、项目、Stars、语言、赛道、报名者、上线时间、最后更新。
5. **赛道分布**：18 个分类的卡片（项目数 + Stars 合计），点击进入分类页。
6. **精选项目**：`featured-projects.json`（约 80 个）按 Stars/相关性混排。
7. **DeepSeek-native 专区**：启发式命中的项目入口。
8. **入口导航**：开发者目录、生态报告、CSV 下载。
9. **页脚**：免责声明（`stats.disclaimer`）、快照时间、GitHub 仓库链接。

### 3.2 排行榜页（核心页面）

**默认视图：总榜**，行字段固定为：

```text
排名 | 项目 | Stars | 语言 | 赛道 | 报名者 | 上线时间 | 最后更新
```

交互（全部客户端完成，数据来自 `showcase/data/projects.json`）：

- **排序切换**：Stars / 上线时间（新→旧）/ 最后更新（新→旧）/ 名称。
- **赛道筛选**：18 个分类多选。
- **语言筛选**：Python / TypeScript / Rust / Go / JavaScript 等。
- **Stars 区间筛选**：>10k / 1k–10k / 100–1k / 1–100 / 0。
- **深度筛选**：DeepSeek-native、身份已确认、非 Fork、harness_relevance=high。
- **分页或虚拟滚动**：704 个仓库全部可见（默认按 Stars 排序，前 40 条在 README 里也有）。

**分赛道视图**：URL 带 `?cat=` 时只显示该赛道，标题显示“agent-harness（130 个项目）”；列与总榜一致。

每个排行榜行点击进入项目详情页。

### 3.3 分类页

与 `docs/analysis/by-category/*.md` 对应：18 个页面，每页是该赛道的完整仓库列表，列与排行榜一致（项目 / Stars / 语言 / 报名者 / 角色 / 相关性 / 上线时间 / 最后更新）。分类页顶部放该分类的一句话说明和数量。

### 3.4 项目详情页

字段优先级按“是否值得学”排列：

1. 项目名 + GitHub 链接 + Stars + 分类 + DeepSeek-native 标记；
2. **时间三要素**：上线时间（`created_at`）、最后更新（`pushed_at`）、指标采集时间（`captured_at`）；
3. **语言**（主语言 + `languages_top` 占比，如有）；
4. **简介**（来源描述，README 摘要兜底）；
5. **报名者信息**：报名者 X、GitHub 身份状态（显式 / 未确认 / 组织仓库等）、角色标签（疑似作者 / 组织仓库 / 自称贡献者…）；
6. **相关性**：harness_relevance（高/中/弱/不明）；
7. **元数据**：License、Topics、Homepage、Latest release、Fork 关系；
8. **注意事项**：404 仓库显示“链接不可用”；owner 与报名者不一致时显式提示“仓库 owner 不等于报名者”。

### 3.5 开发者目录 / 详情页

- 目录页：列表带 意图 / 身份状态 / 项目数，支持按字母和状态筛选；769 人用分页。
- 详情页：对应 `developers/x-<username>.md` 的内容：档案（X、GitHub、意图、身份）、申请摘录、代表项目表、备注；GitHub 未确认时显示“未在来源中确认”，并给出“如何补充”的说明（PR/issue 流程）。

### 3.6 生态分析页

展示 `docs/analysis/ecosystem-report.md` 的要点：规模、赛道分布图、语言分布、DeepSeek-native 列表、异常清单（同仓多人报名、高星弱相关、组织仓库、Fork）。图表数据直接来自 `stats.json` 的 `category_stats` / `language_stats`。

### 3.7 待确认清单页

对 `exports/review-missing-github-id.csv` 的友好渲染：111 位缺身份、130 位无项目、8 个 404。每个条目提供“我来认领/补充”按钮（跳转 GitHub issue 模板，不实现后端）。

### 3.8 关于页

方法论（`docs/methodology.md`）、数据口径（null / unverified / unclassified 的含义）、快照与刷新策略、许可与免责声明、贡献方式。

## 4. 数据流（构建时静态生成）

```text
raw-data/  ──►  data/applicants.json ──►  showcase/data/*.json ──►  静态页面
                                        （prep-showcase 生成）        （SSG/构建脚本）
```

- 网站构建 = `npm run refresh`（数据） + 站点生成器读取 `showcase/data/` 渲染 HTML。
- **不做运行时数据请求**：Stars 等全部是构建时的快照值，页脚统一标注“数据采集于 2026-08-03，非实时”。
- 搜索用静态索引（lunr/flexsearch 或构建时生成 JSON 索引），不依赖后端。

## 5. 技术方案建议

| 选项 | 适合场景 | 备注 |
|---|---|---|
| **Astro**（推荐） | 内容型静态站，Markdown/JSON 友好 | 每个分类/开发者/项目可做静态页面，构建快 |
| VitePress | 文档型 | 排行榜交互需要额外组件，稍微勉强 |
| Next.js（`output: export`） | 团队熟悉 React | 静态导出，无后端 |
| 纯 HTML + JSON（零框架） | 极简 MVP | 一个 `app.js` 读 `showcase/data/` 渲染；部署最简单 |

托管：GitHub Pages / Cloudflare Pages / Vercel（国内访问以 Cloudflare Pages 或自托管为佳）。

## 6. 诚信展示规则（不可妥协）

1. `identity_confidence` 不是 `explicit` 时，开发者详情页必须显示“身份未确认”，不得把 `repo_owner_hint` 渲染为 GitHub 账号。
2. `github_metrics.status = not_found` 的项目，链接置灰并标注“仓库不可用”。
3. 每个数字旁边允许显示“快照时点”提示；禁止标注“实时”。
4. 分类为 `unclassified` 时显示“未分类”，不猜标签。
5. 首页与页脚保留社区免责声明（`stats.disclaimer`）。
6. “报名者”与“仓库作者”两个概念在 UI 文案中严格区分。

## 7. 迭代计划

**MVP（第一版）**

- 首页（KPI + Top 10 + 分类入口）
- 排行榜页（排序 + 赛道/语言/Stars 筛选）
- 分类页（18 个静态页）
- 开发者目录 + 详情页
- 项目详情页
- 关于页 + 免责声明

**v1.1**

- 搜索（名称 / 描述 / 报名者）
- 待确认清单页 + GitHub issue 认领模板
- 生态分析页（图表）

**v1.2+（可选）**

- 多快照时间线（对比不同 snapshot 的 Stars 变化）
- i18n（中文为主，英文副本）
- RSS / sitemap；DeepSeek-native 专题页

## 8. 明确不做的事

- 不做实时 GitHub 指标（保持快照语义）；
- 不做用户登录/后台（静态站 + issue 驱动更新）；
- 不做身份猜测算法；
- 不展示私信报名内容。
