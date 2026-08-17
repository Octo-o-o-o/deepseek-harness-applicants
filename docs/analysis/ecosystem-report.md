# Agent Harness 报名生态分析（离线 snapshot）

> Snapshot: `2026-08-03-manual` · 终局封存 2026-08-17 21:36（北京时间）· 数据层: `data/applicants.json`  
> **非官方、非录取名单**。星标为历史 snapshot，非实时。

## 1. 规模

| 指标 | 数量 |
|------|-----:|
| 原始 X 回复入库 | 1376 |
| 开发者记录 | **972** |
| 有代表作的开发者 | **803** |
| 无代表作（表态/仅 ID/灌水等） | **169** |
| 项目挂接记录 | **902** |
| 不重复仓库 URL | **882** |
| 显式 GitHub 账号 | **698** (71.8%) |
| DeepSeek-native 启发式命中 | **149** |
| 有 metrics 的仓库 stars 合计 | **1,365,775** |
| 有 metrics 仓库数 | **870** |

去重修复：本轮合并了 **0** 条重复项目行（0 位开发者）。

## 2. 赛道分布（按不重复仓库）

| 类别 | 仓库数 |
|------|-----:|
| coding-agent | 146 |
| agent-harness | 141 |
| skills | 118 |
| memory-context | 80 |
| agent-orchestration | 72 |
| agent-workspace | 59 |
| tooling-automation | 48 |
| agent-client | 37 |
| infrastructure | 31 |
| creative-tools | 30 |
| research-evaluation | 27 |
| security-governance | 26 |
| unclassified | 22 |
| developer-tools | 21 |
| research-tools | 11 |
| education | 7 |
| other | 3 |
| domain-application | 3 |

解读（保守）：

- **agent-harness / coding-agent / agent-orchestration** 仍是报名核心，符合招募帖定位。
- **skills / memory-context / agent-workspace** 构成第二梯队，反映「可插拔能力 + 工作台」热度。
- **unclassified** 仍有一定比例：描述为空或名称无法关键词归类，不强行贴标签。

## 3. 语言分布（GitHub primary language）

| 语言 | 仓库数 |
|------|-----:|
| TypeScript | 266 |
| Python | 243 |
| Rust | 86 |
| JavaScript | 69 |
| Go | 63 |
| Swift | 23 |
| (none) | 21 |
| HTML | 16 |
| Java | 14 |
| C++ | 13 |
| Shell | 11 |
| C | 6 |
| C# | 5 |
| Kotlin | 5 |
| Ruby | 5 |

## 4. 影响力分层（不重复仓库，按 stars）

| 层 | 定义 | 数量 |
|----|------|-----:|
| S | ≥ 10,000★ | 31 |
| A | 1,000–9,999★ | 73 |
| B | 100–999★ | 136 |
| C | 1–99★ | 485 |
| Z | 0★ 或无 metrics | 157 |

总榜与分赛道榜见 [leaderboards.md](./leaderboards.md)。

## 5. DeepSeek-native 信号

启发式关键词（名称/描述/topics 含 deepseek、reasonix、dscode 等）命中 **149** 个不重复仓库。  
这不代表官方背书，只说明社区已出现一批「围绕 DeepSeek 模型适配」的自建工具链。

Top 命中见 leaderboards 专节。

## 6. 多项目报名者

共 **74** 人挂接 ≥2 个仓库。Top 15：

| X | Projects | GitHub | Repos |
| --- | ---: | --- | --- |
| @ChenY99251 | 6 | mchenziyi | mchenziyi/QiuQiuPro, mchenziyi/oh-my-reasonix, mchenziyi/agent-builder-skill, mc |
| @zhuangbiaowei | 6 | — | zhuangbiaowei/smart_agent, zhuangbiaowei/smart_bot, zhuangbiaowei/smart_brain, z |
| @bluth111 | 5 | — | yuanchenglu/deepcode, yuanchenglu/deepseek_runtime, yuanchenglu/deepseekagent, y |
| @kinpoe_ray | 5 | kinpoe-ray | op7418/CodePilot, ZSeven-W/openpencil, KunAgent/Kun, Chasen-Liao/SuperMew, Chase |
| @Moebl4ck | 5 | Moeblack | Moeblack/ComfyUI-Anima, Moeblack/AnimaImagineSkill, Lianues/Iris, Lianues/Lim-Co |
| @t20000622yy | 4 | — | mco-org/mco, mco-org/squad, tt-a1i/archify, tt-a1i/hive |
| @aaravarr | 3 | aaravarr | aaravarr/openrouter-proxy, aaravarr/claudex, aaravarr/animapower |
| @GiggleLiu | 3 | GiggleLiu | CodingThrust/problem-reductions, QuantumBFS/quantum.harness, QuantumBFS/Yao.jl |
| @lispking | 3 | — | lispking/agent-io, lispking/ferrum-bot, lispking/suix |
| @skyloevil | 3 | skyloevil | skyloevil/OpenSkald, vllm-project/vllm, skyloevil/codex-sdd |
| @yifanxu_ephai | 3 | yifanxuaaa | Ephemeral-AI-Lab/ephemeral-sandbox, synvo-ai/local-cocoa, synvo-ai/mobile-cocoa |
| @ZhenVictorHuang | 3 | ZhenHuangLab | ZhenHuangLab/collaborating-with-claude-code, ZhenHuangLab/collaborating-with-gem |
| @againstllmex | 2 | wxy2ab | wxy2ab/sgar, wxy2ab/against-llm-mediocrity |
| @BELLOSHEHU14718 | 2 | LING71671 | LING71671/open-reverselab, Hmbown/CodeWhale |
| @Benda95787 | 2 | KylinMountain | KylinMountain/TradingAgents-AShare, VectifyAI/OpenKB |

## 7. 数据缺口（诚实）

| 缺口 | 数量 | 说明 |
|------|-----:|------|
| 有项目但无显式 GitHub 账号 | 206 | 见 `exports/review-missing-github-id.csv`；**不**用 owner 冒充 |
| 无项目记录 | 169 | 见 `exports/review-no-project.csv` |
| 仓库 404 | 12 | 见 `exports/review-github-404.csv` |
| 无 GitHub 描述 | 23 | 上游为空 |
| unclassified | 22 | 宁可空着不硬猜 |

## 8. 使用建议

1. 机器分析优先读 `data/applicants.json`（canonical）。  
2. 表格分析用 `exports/*.csv`。  
3. 引用 stars 时务必写清 snapshot 时间。  
4. 需要更新时：**新 snapshot**，不要静默覆盖理解成实时榜。

## 9. 导出索引

| 文件 | 内容 |
|------|------|
| [exports/applicants.csv](../../exports/applicants.csv) | 开发者表 |
| [exports/projects.csv](../../exports/projects.csv) | 去重项目表 |
| [exports/review-missing-github-id.csv](../../exports/review-missing-github-id.csv) | 待确认 GH 身份 |
| [exports/review-no-project.csv](../../exports/review-no-project.csv) | 无仓库记录 |
| [exports/review-github-404.csv](../../exports/review-github-404.csv) | 404 仓库 |
| [leaderboards.md](./leaderboards.md) | 总榜 / 赛道榜 |
