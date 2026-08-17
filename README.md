# DeepSeek Harness 内测报名者档案库

> **这是社区维护的非官方档案，与 DeepSeek 无关。**

**统计截止至北京时间 2026 年 8 月 17 日 21:36。本档案已封存，不再滚动更新。完整收尾见 [封存说明](docs/analysis/closing.md)。** 文中开发者数、仓库数、Stars 等规模数字均以此为快照时点，不再滚动刷新。

仓库地址：<https://github.com/Octo-o-o-o/deepseek-harness-applicants>

[![validate](https://github.com/Octo-o-o-o/deepseek-harness-applicants/actions/workflows/validate.yml/badge.svg)](https://github.com/Octo-o-o-o/deepseek-harness-applicants/actions/workflows/validate.yml)

## 在线展示（人类友好）

除了仓库里的 Markdown 档案，还有一个适合直接浏览的静态网站：

**<https://deepseek-harness-applicants.octoooo.com/>**

上面有排行榜（Stars / 上线时间 / 最后更新）、18 个赛道索引、项目与开发者检索、生态分析等。数据与仓库同源（快照时点，非实时），由[千手工作室](https://octoooo.com/)与 dongzq1980 共同收集数据和制作展示。

这个仓库记录了 DeepSeek Harness 内测招募活动中报名者的公开信息。招募帖要求报名者在 X 上回复：**X 身份、GitHub ID、代表性开源项目**。我们把整场活动整理成一个可检索、可审计、可复现的结构化档案，供以下人群使用：

- **报名者本人**：在 `developers/` 里找到自己的页面，确认档案是否准确；
- **Harness 生态开发者**：通过排行榜、赛道索引、开发者档案，快速找到想学习、想交流、想合作的项目；
- **研究者 / 数据分析**：直接使用 `data/` 下的规范化 JSON 和 `exports/` 下的 CSV。

档案是**开发者为中心**的：

```text
开发者
├── X 身份
├── GitHub 身份（仅当来源中显式给出）
├── 背景
└── 代表项目
```

项目是挂在开发者记录下的证据，**不是**主实体；仓库 owner 不会自动被视为报名者本人。

## 数据规模（快照 `2026-08-03-manual`，含至 2026-08-17 的增量，已封存）

| 层 | 来源 | 数量 |
|----|------|-----:|
| X 回复 | X API Recent Search（全量 + 增量续拉）+ 离线 `t.co` 展开 | **1376** |
| 开发者 | 规范化后的报名者 | **972** |
| 项目（行 / 不重复 URL） | 回复与报告中的链接 | **902 / 882** |
| 显式 GitHub 账号 | 仅当正文明确写出 | **698** |
| GitHub 指标 | `gh` REST 快照 | **870** 行正常 · **12** 行 404 |

**计数口径**：“项目行”指每条开发者→项目挂接记录（902）；“不重复 URL”指不同仓库（882）。指标按挂接行统计。所有数字以 `data/applicants.json` → `dataset.normalized_counts` 为准，不要用文档里的文字数字做机器判断。终局叙述见 [封存说明](docs/analysis/closing.md)。

## 项目排行榜（快速入口）

榜单按 GitHub Stars 排序，标注**上线时间**和**最后更新时间**（均为快照时点，非实时）：

- 完整榜单：[总榜 Top 40 + 18 个分赛道 Top 10](docs/analysis/leaderboards.md)
- 赛道索引：[按赛道浏览全部项目](docs/analysis/by-category/README.md)
- DeepSeek-native：[与 DeepSeek 相关的项目（启发式）](docs/analysis/deepseek-native.md)
- 表格下载：[`exports/leaderboards.csv`](exports/leaderboards.csv)（全量不重复仓库，含时间列）

### 总榜 Top 10（快照）

| # | 项目 | Stars | 语言 | 赛道 | 报名者 | 上线时间 | 最后更新 |
| ---: | --- | ---: | --- | --- | --- | --- | --- |
| 1 | [vllm-project/vllm](https://github.com/vllm-project/vllm) | 88004 | Python | memory-context | [@skyloevil](https://x.com/skyloevil) | 2023-02-09 | 2026-08-03 |
| 2 | [nexu-io/open-design](https://github.com/nexu-io/open-design) | 83268 | TypeScript | coding-agent | [@JoyLi629](https://x.com/JoyLi629) | 2026-04-28 | 2026-08-03 |
| 3 | [lobehub/lobehub](https://github.com/lobehub/lobehub) | 81142 | TypeScript | agent-workspace | [@lobehub](https://x.com/lobehub) | 2023-05-21 | 2026-08-03 |
| 4 | [bytedance/deer-flow](https://github.com/bytedance/deer-flow) | 79024 | Python | agent-harness | [@taohe669360](https://x.com/taohe669360) | 2025-05-07 | 2026-08-03 |
| 5 | [Egonex-AI/Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) | 77233 | TypeScript | developer-tools | [@YuxiangLin_Lum](https://x.com/YuxiangLin_Lum) | 2026-03-15 | 2026-07-30 |
| 6 | [santifer/career-ops](https://github.com/santifer/career-ops) | 62573 | JavaScript | coding-agent | [@luochenkafei](https://x.com/luochenkafei) | 2026-04-04 | 2026-08-03 |
| 7 | [HKUDS/nanobot](https://github.com/HKUDS/nanobot) | 46528 | Python | memory-context | [@marco_theorys](https://x.com/marco_theorys) | 2026-02-01 | 2026-08-03 |
| 8 | [Hmbown/CodeWhale](https://github.com/Hmbown/CodeWhale) | 40383 | Rust | agent-harness | [@BELLOSHEHU14718](https://x.com/BELLOSHEHU14718) | 2026-01-19 | 2026-08-03 |
| 9 | [AstrBotDevs/AstrBot](https://github.com/AstrBotDevs/AstrBot) | 38642 | Python | infrastructure | [@LSoulter20185](https://x.com/LSoulter20185) | 2022-12-08 | 2026-08-05 |
| 10 | [chatchat-space/Langchain-Chatchat](https://github.com/chatchat-space/Langchain-Chatchat) | 38498 | Python | memory-context | [@huang_zhiguo](https://x.com/huang_zhiguo) | 2023-03-31 | 2025-11-10 |

> 高星不等于高相关：个别项目与 Agent Harness 关联较弱（见[异常清单](docs/analysis/anomalies.md)）。Stars 是快照时点的数字，不代表实时状态。

## 如何浏览（按角色）

**我是报名者** → [开发者目录](developers/README.md)，按 X 用户名找到自己的页面（`developers/x-<你的用户名>.md`）。页面包含：档案、申请摘录、代表项目（Stars/上线/最后更新/语言/角色）、备注。GitHub 身份标注为“未确认”时，表示来源里没有显式给出，需要你补充说明。

**我想找项目学习** → 三条路径：
1. [总榜 / 赛道榜](docs/analysis/leaderboards.md)：先看 Stars，再看“上线时间 / 最后更新”判断项目活跃度；
2. [赛道索引](docs/analysis/by-category/README.md)：按 agent-harness、coding-agent、skills、memory-context 等 18 个赛道筛选；
3. [生态分析报告](docs/analysis/ecosystem-report.md)：了解整个报名生态的分布与趋势。

**我想做数据分析** → `data/applicants.json`（权威）、`data/projects.json`（反查索引）、`exports/*.csv`（表格/BI）、[数据格式说明](docs/data-schema.md)。

## 离线重建（不重新调用 X API）

```sh
npm run build            # 原始数据 → 规范化档案 → 开发者页
npm run enrich           # GitHub 基础指标（仅拉取快照中缺失的仓库）
npm run enrich:deep      # 语言 / README 摘要 / Release / Fork（不 clone 代码）
npm run offline          # 补全 + 置信度 + 定稿（离线）
npm run prep-showcase    # 生成网页展示用的 JSON 包
npm run check            # 校验 + 测试
```

也可以一条命令跑完：`npm run refresh`。当前快照下 GitHub 步骤有缓存保护，**不会产生任何 API 调用**。每个脚本的职责见 [scripts/README.md](scripts/README.md)。

**注意**：X 回复抓取消耗 API 额度。本地已有档案时请用 **增量**：`node scripts/fetch-x-replies-api.mjs --incremental`（只拉 `max_id` 之后的新回复）。全量须显式 `--full`；裸跑会被拒绝以防误扣费。当前 Layer-0 共 **1376** 条回复在 `raw-data/x/replies.json`（最后增量：2026-08-17，已封存）。

## 数据模型速览

`data/applicants.json` 包含 `dataset`、`applicants`、`unresolved_submissions`。每位开发者有 `developer_id`、`x_username`、可选的 GitHub 身份、`background`、`representative_projects`、`notes` 和 `source`（来源证明）。`data/projects.json` 是辅助反查索引，`developer_id` 指回报名者记录，**不**断言仓库所有权。

关键约定：

- `null` = 来源中没有该信息；
- `unverified` / `unresolved` = 来源提到了但无法确认；
- `github_username` 只在来源显式给出时填写，**仓库 owner 绝不冒充报名者身份**；
- 可变指标（Stars、Fork、最后 push）只放在 `github_metrics` 里，并带 `captured_at` 时间戳。

## 已知缺口（诚实保留）

- **206** 位报名者有项目但没有显式 GitHub ID（见[待确认清单](docs/analysis/review-queues.md)；owner 提示仅供参考，不能当身份）；
- **169** 位报名者没有代表项目（仅表态 / 仅主页 / 未贴链接）；
- **12** 个仓库 404（可能私有或被删除）；约 **20** 个项目暂无法安全归类（宁可留空，不硬猜）；
- **23** 个项目没有可用描述；Stars 等指标是快照值，不自动刷新；
- X 回复覆盖率为尽力而为（Recent Search 7 天窗 + 分页），不保证与网页展示回复数逐条相等。8 月 5 日至 10 日之间若有回复掉出窗口，档案里可能没有。

## 仓库结构

```text
data/applicants.json       权威开发者档案
data/projects.json         项目反查索引
developers/                每位开发者一个页面
docs/analysis/             生态报告、排行榜、待确认清单、赛道索引、封存说明
exports/                   表格 / BI 用 CSV（含 leaderboards.csv）
raw-data/x/                冻结的 X 回复与抓取状态
raw-data/github/           GitHub 指标快照
scripts/                   构建 / 补全 / 定稿 / 校验脚本
showcase/data/             网页展示用 JSON 包
site/                      Cloudflare Pages 静态站（人类浏览）
```

## 网页展示站

面向人类访客的轻量静态站在 [`site/`](site/)（排行榜、赛道、项目 / 开发者检索、深浅色跟随系统）。

| 项 | 说明 |
|----|------|
| 本地预览 | `npx serve site -p 4173` |
| 数据 | `site/data/*`（由 `npm run prep-showcase` 或 `npm run site:sync` 从 `showcase/data` 同步） |
| 档案更新日期（页内展示） | **2026 年 8 月 17 日 21:36（北京时间），已封存** |
| Cloudflare Pages | Build output directory = `site`；Build command 可留空。详见 [site/README.md](site/README.md) |

AI / 研究用途仍以本仓库 `data/`、`docs/`、`exports/` 为准；网站只是展示层。

## 许可

除个别文件另有说明外，仓库内容采用 [MIT License](LICENSE)。对外分发前请先阅读原始调研报告的来源说明（[sources/README.md](sources/README.md)）。

## 致谢

感谢 [dongzq1980](CONTRIBUTORS.md) 在活动期间的数据收集贡献。完整的贡献者记录见 [CONTRIBUTORS.md](CONTRIBUTORS.md)。
