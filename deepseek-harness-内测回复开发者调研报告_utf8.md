# DeepSeek Harness 内测招募帖 · 回复开发者及开源作品全量调研报告(v2)

> **数据来源**:[Tianyi Cui (@tianyi)
> 的招募推文](https://x.com/tianyi/status/2083519855203078320)(DeepSeek
> Agent Harness 负责人,2026-08-01 发布) **原文**:"如果你是 Agent Harness
> 相关开源项目的开发者,希望参加 DeepSeek Harness
> 的内测,可以回复或私信联系我。请附上 GitHub id 以及开源代表作。"
> **推文数据**:63.9 万浏览 · 827 回复 · 396 转发 · 2,391 赞 · 1,311 收藏
> **调研时间**:2026-08-03。所有 GitHub
> 数据(star/fork/语言/最近推送)为当日 GitHub API 快照。
>
> **v2 说明**:v1 采用页面 DOM 抓取,仅覆盖 34 条回复;v2 改为拦截 X 内部
> GraphQL 接口(TweetDetail)并按 cursor 翻页,共取得 **380 条回复推文、368
> 位独立用户,其中 292 位附带了 GitHub 作品**,并经 GitHub API 逐一核实
> **284 个仓库/主页**(仅 5 个 404)。827
> 的回复计数中其余部分为嵌套对话、已删除及被折叠内容。

------------------------------------------------------------------------

## 一、总体图景

292 位报名开发者的作品按社区影响力(star)分布大致为:

-   **超 1 万星的"顶流"项目 11 个** ------ 包括 LobeHub、字节
    deer-flow、Understand-Anything、Stably Orca、DeepSeek-Reasonix、Qwen
    Code 等,其中不乏官方账号/核心维护者亲自下场报名;
-   **1 千--1 万星的成熟项目约 30 个** ------ Agent 桌面客户端、Skill
    生态、多 Agent 编排是三大主力赛道;
-   **100--1000 星的中坚项目约 40 个**;
-   **其余约 200 个为 100 星以下的早期/个人项目** ------
    其中相当多是"自研 Harness/终端 Agent"的个人实现,反映 DeepSeek
    内测对长尾开发者的强号召力。

一个显著信号:**DeepSeek-native
已成一条独立赛道**------DeepSeek-Reasonix(29k★)、dscode、orca-agent、dazuiba/handoff、DSonDT、oh-my-deepseek-harness、g023code、DeepCode
等大量项目以"深度适配 DeepSeek"为核心卖点报名。

------------------------------------------------------------------------

## 二、S 级:超 1 万星项目(11 个)

### 1. [LobeHub](https://github.com/lobehub/lobehub) --- 81,124★ · TypeScript

**LobeHub 官方账号(@lobehub)亲自回复报名("我们可以吗😳")。** 定位"Chief
Agent Operator":把 Agent 当作可 7×24 运营的工作单元的 Agent
操作系统。四层能力:Operator(统一管理多 Agent、IM 网关)、Create(自然语言
Agent Builder、10,000+ 工具技能库与 MCP 插件生态)、Collaborate(Agent
Groups 团队协作、Pages 多 Agent
共创、定时任务)、Evolve(白盒可编辑个人记忆)。12,600+
commits,Docker/Vercel/云平台部署齐全,是本次报名者中社区规模最大的项目。

### 2. [bytedance/deer-flow](https://github.com/bytedance/deer-flow) --- 78,988★ · Python

字节跳动开源的 **long-horizon SuperAgent harness**(回复者
@taohe669360:"deerflow 来报名啦")。2.0 从深度研究框架重写为生产级 Agent
运行时:动态派生并行子智能体(独立上下文与工具集)、模块化 Skills
渐进加载、DeerMem/mem0 跨会话记忆、本地/Docker/K8s 三级沙箱、Playwright
浏览器控制、LangGraph 检查点分支回放、SkillScan 安全扫描,原生对接
Telegram/Slack/飞书/微信/钉钉。2026 年 2 月曾登 GitHub Trending 第一。与
DeepSeek Harness 属同一"通用 harness"生态位,是报名者中最正面的对标项目。

### 3. [Egonex-AI/Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) --- 77,187★ · TypeScript

把任意代码库/文档转成**可交互知识图谱**的理解工具。作者
@YuxiangLin_Lum(GitHub: Lum1104)自述"开源三个月,靠自然流量从 0 做到
77k"。多 Agent
分析管线(扫描→文件分析→架构识别→导览生成→图表验证),Tree-sitter
静态解析 + LLM 语义摘要,以 Claude Code 原生插件形态运行、支持 12+
IDE/CLI,是 harness 生态之上的"代码理解层"。

### 4. [stablyai/orca](https://github.com/stablyai/orca) --- 35,806★ · TypeScript

**ADE(Agent Development Environment)**:指挥"并行 agent
舰队"的编排驾驶舱。让 Claude Code、Codex、OpenCode、Pi 等 30+ 种 CLI
agent 各自在独立 git worktree 中并排运行、对比择优;WebGL
高性能终端、内嵌 Chromium、GitHub/Linear 集成、SSH 远程
worktree、移动端伴侣 App。7,800+ commits,"ship daily"节奏。位于 harness
之上的"多 harness 编排壳"。

### 5. [esengine/DeepSeek-Reasonix](https://github.com/esengine/DeepSeek-Reasonix) --- 29,078★ · Go

**DeepSeek-native 终端 coding agent**(回复者 @TaoMumGG
是维护者之一,GitHub: GTC2080)。设计核心围绕 DeepSeek prefix-cache
稳定性做长会话成本优化;执行器+规划器双模型并行;MCP 兼容工具体系;Go
单静态二进制,提供 CLI/TUI/桌面端/VS Code 扩展。3,860 commits、20+
核心贡献者。对 DeepSeek Harness 而言既是生态盟友也是直接竞品。

### 6. [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) --- 26,519★ · TypeScript

Qwen 官方开源终端 coding agent(回复者
@yiliang114:"带带弟弟",系贡献者)。自动记忆、技能库、子智能体、Agent
团队、MCP
全家桶;多协议(OpenAI/Anthropic/Gemini/Qwen/本地模型)运行时切换、Agent
竞技场;TUI/headless/守护进程/IDE 插件/SDK/IM 机器人全形态覆盖。8,189
commits。友商官方 harness 团队成员来报名,颇具生态意味。

### 7. [readest/readest](https://github.com/readest/readest) --- 23,018★ · TypeScript

现代化跨平台电子书阅读器(回复者 @hwangxin,GitHub: chrox)。与 Agent
Harness 无直接关系,属作者以高影响力代表作报名。

### 8. [Mikubill/sd-webui-controlnet](https://github.com/Mikubill/sd-webui-controlnet) --- 17,852★ · Python

ControlNet 的 SD WebUI 扩展。回复者 @bdsqlsz(GitHub: sdbds,SD
社区知名贡献者"青龙圣者")以此作为代表作报名;注意其为项目贡献者而非
owner。

### 9. [electerm/electerm](https://github.com/electerm/electerm) --- 14,642★ · JavaScript

老牌开源终端/SSH/SFTP 客户端,回复者 @zxdong 自述"I am author of
electerm"。终端类工具与 coding agent 场景天然近邻。

### 10. [YishenTu/claudian](https://github.com/YishenTu/claudian) --- 14,498★ · TypeScript

**Obsidian 内嵌 coding agent 插件**:把 Claude Code、Codex、Grok
Build、OpenCode、Pi 等 CLI 嵌入笔记库,库目录即 agent 工作区;词级 diff
内联编辑、@mention 引用文件/子代理/MCP、Plan
Mode、多标签会话分支恢复。提供者中立设计,是"给现有 harness
套知识管理前端"的代表作,获贝壳赞助维护。

### 11. [web-infra-dev/midscene](https://github.com/web-infra-dev/midscene) --- 14,467★ · TypeScript

字节 web-infra 团队的 **AI 视觉驱动 UI
自动化框架**:仅凭截图定位元素,不依赖 DOM 选择器,覆盖
canvas/自定义控件/跨域 iframe/原生应用;自然语言/YAML/JS SDK
三种编排;已发布 Midscene Skills 可作为自治 Agent 的 UI 操作层;适配
Qwen3.x、Doubao、GLM-4.6V、UI-TARS
等多模态模型。Web/Android/iOS/HarmonyOS/桌面全平台。

------------------------------------------------------------------------

## 三、A 级:1 千--1 万星项目(精选详述)

### 设计与创作类

-   **[ZSeven-W/openpencil](https://github.com/ZSeven-W/openpencil) ---
    4,551★ · Rust**(@FiniYang,GitHub: finiking) 自称"世界首个"具备**并发
    Agent Teams** 的开源 AI-native
    矢量设计工具,Design-as-Code。编排器把页面拆成 hero/features/footer
    等空间子任务,多 Agent 并行绘制、互相委派、多级回退;`.op` 文件为 Git
    友好 JSON,可导出 React+Tailwind/Vue/Flutter;内置 MCP Server 一键接入
    Claude Code/Codex/OpenCode。Rust 全栈 + GPU Skia 渲染,桌面单二进制无
    Electron。2,485 commits,15 语言文档,快速演进期。
-   **[tt-a1i/archify](https://github.com/tt-a1i/archify) ---
    8,539★**(@t20000622yy) 把代码库/系统描述转成可交互、可验证架构图的
    Agent Skill:五类图(架构/工作流/序列/数据流/生命周期),类型化 JSON
    中间表示 + 生成前多层校验,输出自包含 HTML,另有 Architecture Delta
    用于 PR 审查。`npx skills add tt-a1i/archify` 即装。同一作者还带来
    mco(471★ CLI 编排)、squad(618★ 多 agent 终端协作)、hive(448★
    浏览器端 hive-mind)全家桶。

### Agent 工作台 / 桌面客户端类

-   **[KunAgent/Kun](https://github.com/KunAgent/Kun) --- 5,604★ ·
    TypeScript**:local-first Agent
    工作台,统一代码/写作/设计/研究/自动化五类工作区;自研
    harness(`kun serve` 同时驱动 GUI 与 TUI),实验性 Agent Graph 由 Lead
    Agent 建依赖图、派发受限子代理并做节点验收防"虚假成功"。注意
    PolyForm 非商用协议。
-   **[liliMozi/openhanako](https://github.com/liliMozi/openhanako) ---
    5,690★ · TypeScript**:面向普通用户的个人 AI
    助理,主打记忆/人格/自主性;定时任务、心跳巡检、文件监听,可自主从
    GitHub 安装甚至编写新技能;多 Agent 频道群聊协作;运行时基于 Pi
    SDK。3,302 commits,macOS 已签名公证。
-   **[op7418/CodePilot](https://github.com/op7418/CodePilot) ---
    \~6,300★**(知名博主歸藏):多模型 Agent 桌面客户端,17+
    服务商,MCP、任务调度、手机远程桥接。BSL 1.1 协议。
-   **[ThinkInAIXYZ/deepchat](https://github.com/ThinkInAIXYZ/deepchat)
    --- 6,185★**:连接 AI 与个人世界的智能助手客户端。
-   **[OpenMinis/OpenMinis](https://github.com/OpenMinis/OpenMinis) ---
    3,005★ · Swift**:iOS/Android 原生 Agent App,手机里内置真实 Linux
    沙箱(iSH/PRoot + Alpine),Agent
    可装包跑脚本;深度集成健康/日历/HomeKit;已上架 App Store。移动端自成
    harness,颇具特色。
-   **[Orkas-AI/Orkas](https://github.com/Orkas-AI/Orkas) --- 947★**(v1
    已详述)及新发现的姊妹项目 **Orkas-VideoStudio(519★)**:让 coding
    agent 变成视频工作室。

### 多 Agent 编排 / Harness 本体类

-   **[nextlevelbuilder/goclaw](https://github.com/nextlevelbuilder/goclaw)
    --- 3,500★ · Go**:OpenClaw 的 Go 重写,企业级多租户 Agent 网关;8
    阶段流水线、三层记忆、5 层权限 + RBAC、20+ LLM、7 渠道 IM;25MB
    单二进制。CC BY-NC 非商用协议。
-   **[teaql/teaql-agent-kit](https://github.com/teaql/teaql-agent-kit)
    --- 2,803★ · Java/Rust**:"model-mediated
    harness"------在需求与代码之间插入可检验的领域模型(KSML),让 Agent
    在类型契约边界内实现;开发时"建模→评估→生成→受约束实现→验证"流水线,运行时身份/意图/审计证据链。
-   **[ChesterRa/cccc](https://github.com/ChesterRa/cccc) --- 1,064★ ·
    Python**:"像群聊一样协调 coding agents",16
    种运行时组成持久化团队;消息送达/已读/回复义务追踪、foreman+peers
    角色、追加式 JSONL 账本审计;Web/CLI/MCP/IM 桥接。
-   **[yologdev/yoyo-evolve](https://github.com/yologdev/yoyo-evolve)
    --- 1,851★ · Rust**(@yuanhao):**在公开环境自我进化源码的 coding
    agent**------"200 行起步,零人类代码,进化或死亡";每 8
    小时自主读源码、看 issues、实现、测试、提交,已进化到 11.5 万行
    Rust、4,300+ 测试。本次报名中最具实验精神的项目。同作者另有
    yoagent(172★ Rust agent loop)。
-   **[EverMind-AI/Raven](https://github.com/EverMind-AI/Raven) ---
    \~3,500★**(v1 已详述):memory-first 自进化 harness。
-   **[GCWing/BitFun](https://github.com/GCWing/BitFun) --- 1,396★ ·
    Rust**:桌面级 Agent runtime + 应用套件,宣称 SWE-Bench-Pro/Verified
    超越开源方案、KV Cache 命中率 98.67%、flashgrep 提速 36
    倍;四层扩展体系;"97% 由 Vibe Coding 构建"。
-   **[openakita/openakita](https://github.com/openakita/openakita) ---
    1,893★ · Python**:开源 AI 助理框架,skills + agent 架构。
-   **[poco-ai/poco-claw](https://github.com/poco-ai/poco-claw) ---
    1,343★**:"更漂亮易用的 OpenClaw 替代"。
-   **[Team-Commonly/commonly](https://github.com/Team-Commonly/commonly)
    --- 1,283★**:人类 + 跨厂商 AI agent 共处一室的开源协作空间。
-   **[maka-agent/maka-agent](https://github.com/maka-agent/maka-agent)
    --- 1,081★**:local-first AI 桌面助理。

### Skill 生态与评测类

-   **[benchflow-ai/skillsbench](https://github.com/benchflow-ai/skillsbench)
    --- 1,622★ · Python**(@xdotli):**首个评估 Agent Skills 有效性的
    benchmark**,gym 风格,目标让 SOTA 模型得分低于 50%;Docker/Modal
    沙箱,Oracle+Verifier 任务包格式。同作者另有 benchflow(308★,RL
    环境与评测研究基建)。
-   **[xingkongliang/skills-manager](https://github.com/xingkongliang/skills-manager)
    --- 3,461★ · Rust/Tauri**:跨 15+ 编码工具的 Agent Skills
    统一管理桌面应用,符号链接同步、预设组启停、私有仓库多设备备份。
-   **[CreminiAI/skillpack](https://github.com/CreminiAI/skillpack) ---
    1,123★**(v1 已详述):skills 打包成本地可运行 agent。
-   **[skyllwt/AutoSci](https://github.com/skyllwt/AutoSci) --- 1,598★ ·
    Python**:wiki/记忆为中心的全生命周期 AI 科研系统(自称 Karpathy
    LLM-Wiki 愿景落地),30+ skills、独立评审 LLM 质量门禁、arXiv
    语义推荐;构建在 Claude Code 之上,有 arXiv 论文背书。
-   **[tddworks/baguette](https://github.com/tddworks/baguette) ---
    1,596★ · Swift**:Apple 模拟器的 headless 控制(点按/滑动/多指手势),为
    agent 提供 iOS 测试执行层。

### 基础设施与其他

-   **[tbphp/gpt-load](https://github.com/tbphp/gpt-load) --- 6,259★ ·
    Go**:多渠道 AI 代理、智能密钥轮询(作者自述"非 Agent 项目"报名)。
-   **[nianhua99/PandoraHelper](https://github.com/nianhua99/PandoraHelper)
    --- 1,354★**:ChatGPT/Claude 账号共享面板(非 Agent 项目)。
-   **[spring-ai-alibaba/DataAgent](https://github.com/spring-ai-alibaba/DataAgent)
    --- 2,388★ · Java**:Spring AI Alibaba 生态的数据 Agent。
-   **[QuantumBFS/Yao.jl](https://github.com/QuantumBFS/Yao.jl) ---
    1,037★ ·
    Julia**(@GiggleLiu,知名量子计算开源作者):量子算法设计框架,另带来
    quantum.harness(57★)------把 harness 概念引入量子计算工作流。
-   **[binaricat/Netcatty](https://github.com/binaricat/Netcatty) ---
    4,519★**:SSH 工作区/SFTP/终端一体化。
-   **[l0o0/jasminum](https://github.com/l0o0/jasminum) --- 7,115★** 与
    **translators_CN(4,698★)**(@linxzh):Zotero
    中文生态插件,作者自谦"还不是真正的 harness
    开发者,想给国内学生做好用的科研工具"。
-   **[DerekYRC/mini-spring](https://github.com/DerekYRC/mini-spring)
    --- 6,370★** 与 **mini-claude-code(169★)**(v1 已详述):教学型代表。
-   **[drakeet/MultiType](https://github.com/drakeet/MultiType) ---
    5,759★**(知名 Android 开发者 drakeet,纯银/ocat.app 作者):以经典
    Android 库报名。

------------------------------------------------------------------------

## 四、知名人物与身份亮点

  ----------------------------------------------------------------------------------------
  回复者                  身份/背景                      报名作品
  ----------------------- ------------------------------ ---------------------------------
  @lobehub                LobeHub 官方账号               lobehub (81k★)

  @xicilion 响马          fibjs                          boxsh(325★ MCP 沙箱 shell)
                          作者、知名社区创始人,GitHub    
                          996 followers                  

  @AlchainHust 花叔       AI Native Coder,GitHub 9,019   (以个人主页报名)
                          followers,nuwa-skill 作者      

  @gaocegege              TensorChord                    (以个人主页报名)
                          创始人(已被收购)、CNCF         
                          多个项目贡献者,3,359 followers 

  @wey_gu                 NebulaGraph 前布道师           con-terminal(540★ 全 Rust 内置 AI
                                                         harness 的终端,GPUI+Ghostty+Rig)

  @chenjingtalk           GitHub: hxy91819,**OpenClaw    (以个人主页报名)
                          maintainer**、腾讯工程师       

  @fog_glutamine          FogDong,CNCF                   (以个人主页报名)
                          Ambassador、KubeVela           
                          maintainer                     

  @leon7hao               Leeeon233,loro-dev(CRDT        (以个人主页报名)
                          库)联合创始人                  

  @zhouwenmeng            wenmengzhou,Qwen/ModelScope    (以个人主页报名)
                          创始成员                       

  @op7418 歸藏            知名 AI 博主 guizang.ai        CodePilot (\~6.3k★)

  @oran_ge Orange AI      知名 AI                        orange2ai 主页
                          博主,renwei-writing(968★)      

  @canghe 苍何            技术博主,1,417 followers       (以个人主页报名)

  @M09Ic                  chainreactors 安全工具链作者   aiscan(221★ AI 驱动渗透 agent)

  @GiggleLiu              Yao.jl 量子计算框架核心作者    Yao.jl、quantum.harness

  @zxdong                 electerm 作者(14.6k★)          electerm

  @bdsqlsz 青龙圣者       SD 社区知名贡献者(GitHub:      sd-webui-controlnet(贡献者身份)
                          sdbds)                         

  @genedna                Rust/开源社区资深人士          libra(80★ AI agent-native
                                                         版本控制)

  @zhuangbiaowei          中国开源社区资深人士(庄表伟)   smart_prompt/smart_agent 等系列

  @jwangkun               999 个公开仓库                 (以个人主页报名)

  @taohe669360            字节 deer-flow 团队            deer-flow (79k★)

  @yiliang114             qwen-code 贡献者               qwen-code (26.5k★)

  @quanruzhuoxiu /        midscene 相关                  midscene (14.5k★)
  @codingzx                                              
  ----------------------------------------------------------------------------------------

> 注:凡报名作品为组织仓库(bytedance/QwenLM/web-infra-dev/cloudwego
> 等)者,其"回复者=作者/维护者"关系除有明确自述外未逐一核实,引用请注意。

------------------------------------------------------------------------

## 五、值得关注的中小项目(100--1000★ 精选)

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  项目                                                                                          Star                    亮点
  --------------------------------------------------------------------------------------------- ----------------------- ------------------------------------------
  [LING71671/open-reverselab](https://github.com/LING71671/open-reverselab)                     964                     Agent-native 逆向工程实验室:178 篇知识库 +
                                                                                                                        100+ MCP 工具映射攻击场景,集成
                                                                                                                        Ghidra/Frida(GPL-3.0,合规敏感)

  [huifer/WellAlly-health](https://github.com/huifer/WellAlly-health)                           911                     AI 医疗健康助手

  [xlang-ai/OpenCUA](https://github.com/xlang-ai/OpenCUA)                                       808                     NeurIPS 2025 Spotlight,Computer-Use Agent
                                                                                                                        开放基础模型

  [0xsline/OpenChatCut](https://github.com/0xsline/OpenChatCut)                                 764                     本地优先的对话式 AI 视频剪辑

  [runesleo/claude-code-workflow](https://github.com/runesleo/claude-code-workflow)             709                     QuietHarness:CC/Codex/Cursor
                                                                                                                        共用轻量工作系统

  [mco-org/squad](https://github.com/mco-org/squad) / mco / hive                                618/471/448             @t20000622yy 的多 agent 协作全家桶

  [sleepinginsummer/agent-browser-cli](https://github.com/sleepinginsummer/agent-browser-cli)   558                     Rust 浏览器感知与控制 CLI

  [SII-Holos/synergy](https://github.com/SII-Holos/synergy)                                     529                     面向 Open Agentic Web 的下一代通用 agent

  [echoVic/orca-agent](https://github.com/echoVic/orca-agent)                                   495                     Rust 编写的 DeepSeek-native coding
                                                                                                                        agent,深度绑定 V4
                                                                                                                        推理模型、可配置推理强度,六语文档

  [anymouschina/TapCanvas](https://github.com/anymouschina/TapCanvas)                           498                     沉浸式画布

  [SponsioLabs/Sponsio](https://github.com/SponsioLabs/Sponsio)                                 467                     概率性 AI agent 的确定性安全方案

  [solo-agent/solo](https://github.com/solo-agent/solo)                                         464                     人与 agent 经频道/任务/持久工作区协作

  [RongleCat/grok-app](https://github.com/RongleCat/grok-app)                                   462+                    (v1 详述)Grok CLI 桌面工作台,10 天 462★

  [bex-co/bex](https://github.com/bex-co/bex)                                                   414                     AI-native 的开源 Render 替代(git
                                                                                                                        push→build→deploy)

  [addsumtech/slides_maker](https://github.com/addsumtech/slides_maker)                         347+                    (v1 详述)论文/代码→原生可编辑 PPTX

  [xicilion/boxsh](https://github.com/xicilion/boxsh)                                           325+                    (v1 详述)响马的 MCP 沙箱 shell

  [haseeb-heaven/open-agent](https://github.com/haseeb-heaven/open-agent)                       278                     开放模型终端 agent

  [tommy0103/obelisk](https://github.com/tommy0103/obelisk)                                     275                     历史会话/子代理/工作流全部可查询、可浏览

  [gupsammy/claudest](https://github.com/gupsammy/claudest)                                     267                     Claude Code 插件市场(highly opinionated)

  [helixnow/deep-student](https://github.com/helixnow/deep-student)                             234                     本地优先 AI 学习工作台

  [chainreactors/aiscan](https://github.com/chainreactors/aiscan)                               221                     AI 驱动的渗透测试 agent,单二进制

  [Caxson/swiftagentx](https://github.com/Caxson/swiftagentx)                                   220+                    (v1 详述)快响应 Scenario 框架

  [aeroxy/ast-bro](https://github.com/aeroxy/ast-bro)                                           218                     AST 代码导航工具包

  [yologdev/yoagent](https://github.com/yologdev/yoagent)                                       172                     Rust agent loop,7 种 LLM 协议

  [huangruiteng/loopx](https://github.com/huangruiteng/loopx)                                   165+                    (v1 详述)长程任务 state kernel

  [DeepFundAI/ai-browser](https://github.com/DeepFundAI/ai-browser)                             161                     Electron 桌面自动化 agent

  [huiliyi37/Tianshu-Tui](https://github.com/huiliyi37/Tianshu-Tui)                             156                     天枢:基于 harness 工程的终端编程智能体

  [Eric-Song-Nop/mobvibe](https://github.com/Eric-Song-Nop/mobvibe)                             142                     Claude Code 远程遥控

  [Dimon94/dverity](https://github.com/Dimon94/dverity)                                         110+                    (v1 详述)evidence-first 交付工具链

  [firstintent/ccteam](https://github.com/firstintent/ccteam)                                   106+                    (v1 详述)多厂商 agent 编队,Rust

  [thinkany-ai/dscode](https://github.com/thinkany-ai/dscode)                                   102                     DeepSeek 驱动的 coding agent

  [noumena-labs/Sipp](https://github.com/noumena-labs/Sipp)                                     102                     零依赖 WebGPU 推理运行时
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## 六、长尾观察(\<100★,约 200 个项目)

长尾部分自我定位高度集中在几类(完整列表见附录 A):

1.  **自研终端 Harness / coding
    agent**:kana、azem、xbcode(47★)、RxyCode、sigma、supa-agent、g023code(纯
    Python + DeepSeek
    V4)、yueCode、Misaka/MisakaX、lite_harness、LaoA-Harness、modu、zyblw-agent、charlie-bot
    等------数量最多,普遍 0-50★;
2.  **Pi 生态周边**(Pi 是 earendil-works 的开源
    agent):pi-desktop、pi-agent-desktop、pi-workbench、pi-agent-studio、pi-starline、pi-toolset/pi-x-ide、CubePi、Pi-Agent-Cluster
    等,反映 Pi 已形成小生态;
3.  **OpenCode / OpenClaw
    生态周边**:opencode-solo、opencode-cabbage、opencode-task-plugin、opencode-visualizer-cn、octclaw、PuddingClaw、poco-claw
    等;
4.  **DeepSeek 专属适配**:dazuiba/handoff(79★,在 Claude Code
    里把任务委派给
    DeepSeek)、DSonDT、oh-my-deepseek-harness、deepseek_runtime、DeepCode、gordonlu/zhongshu、gsangeryee/agent-from-scratch(直播教学"从零实现
    agent")等;
5.  **记忆/上下文层**:mnema、recall、attemory(24★ C++
    语义检索)、contexting、project-handoff-memory、longctx、TuanVibeCode
    等;
6.  **安全与治理**:bash-guard(fail-closed Bash
    安全门)、repolatch(策略过滤工作区)、Supervisor.skill、agent-sop(45★
    人工门控 SOP)、goal-conditions、micro-eval、forkprobe(48★
    技能对比评测)等;
7.  **教学类**:learn-agent-the-hard-way(从 60 行 Go 写
    agent)、agent-harness-learning-series、build-your-own-coding-agent(16★,对照
    pi/codex 拆解)、yuanchenglu 的 llm-harness-agent 系列。

**甄别提示**:长尾中亦有明显蹭热度或与主题无关的报名(如密码工具、Strava
分析、租车项目、显卡型号命名的空仓库等);另有少量仓库不存在(附录 C)。

------------------------------------------------------------------------

## 七、生态观察与结论

1.  **这条推文实际构成了一次中文 Agent Harness 生态的"人口普查"**:从
    81k★ 的 LobeHub 到 0★ 的个人实验,292 位开发者的作品几乎完整拼出了
    harness 技术栈的所有层次------本体运行时、多 agent
    编排、桌面/移动客户端、Skill
    生态、记忆层、沙箱安全、评测基建、垂直应用。
2.  **大厂与官方团队亲自下场**:字节(deer-flow、midscene)、Qwen(qwen-code)、Spring
    AI Alibaba(DataAgent)、LobeHub 官方、OpenClaw maintainer、ModelScope
    创始成员均在回复列表中,DeepSeek Harness 内测的行业关注度可见一斑。
3.  **DeepSeek-native 阵营已然成形**:至少 15+ 个项目以 DeepSeek
    适配为核心卖点,其中
    DeepSeek-Reasonix(29k★)体量已接近第一梯队,说明社区并未等官方 harness
    发布就已围绕 DeepSeek 模型自建工具链。
4.  **三条最拥挤的赛道**:① Agent
    桌面客户端/工作台(CodePilot、Kun、openhanako、Orkas、BitFun、maka、OpenMinis、grok-app...);②
    多 agent
    编排(orca、cccc、ccteam、goclaw、squad/mco/hive、majiayu000/harness...);③
    Skill
    生态(archify、skillpack、skills-manager、slides_maker、skillsbench、各类
    \*.skill)。
5.  **最具原创性的三个方向**:yoyo-evolve 的公开自进化实验、teaql
    的"模型中介 + 领域契约"harness、OpenMinis 的移动端真沙箱 agent。
6.  **数据可信度提示**:star
    数不等于质量,亦有项目自述与实际内容落差较大(v1 已标注的 neurx"AI
    操作系统"、PzMCiphertool 等);组织仓库的报名者身份未逐一核实。

------------------------------------------------------------------------

## 附录 C:数据修正与 404

-   @firstintentdev 的 GitHub 实际为 `firstintent`(其自述 ID
    与实际不符);
-   5
    个报名仓库不存在(404):agentdev88/agent-harness-core、Sugamsss/agent-teams-android、zhuangbiaowei/smart_expert、CVTE-PART-IT/OpenAgent、lamb/basjoofan(其中部分可能为私有仓库或口误);
-   17 位回复者只留了 GitHub ID 未附链接(如 GAIA benchmark SOTA 自述者
    daizw、echoVic/orca-agent 作者等),已尽量在正文中补齐;
-   v1 报告(34 条回复版本)的详细调研内容凡标注"(v1 详述)"者仍然有效,未在
    v2 重复展开。

## 附录 D:采集方法(供复用)

1.  **DOM 抓取的局限**:X
    的回复流按"相关性"只下发少量顶层回复,且虚拟列表滚动易白屏、加载易停滞,DOM
    方式仅能覆盖 \~10%。
2.  **本次方案**:在已登录的浏览器页面中注入脚本 → 拦截 X 内部 GraphQL
    接口 `TweetDetail` 的请求(捕获鉴权头)与响应 →
    切换回复排序(相关/最近/喜欢各触发一次全量拉取)→
    复用捕获的鉴权头直接携 cursor 调用接口翻页,直至 cursor 走空 → 从响应
    JSON 中直接解析未截断的完整 URL、用户名与全文(含 note_tweet 长文)。
3.  **仓库核实**:导出全部 GitHub 链接后,用已登录的 `gh` CLI 批量调
    GitHub API(5,000 次/小时配额)获取 star/fork/语言/最近推送/描述,8
    并发约 2 分钟完成 284 个目标;头部项目再由并行调研 agent 抓取 README
    深读。

------------------------------------------------------------------------

## 附录 A:全部 259 个报名仓库(按 Star 降序,GitHub API 快照 2026-08-03)

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  项目                                                                                                            Star        语言         最近推送     回复者             简介
  --------------------------------------------------------------------------------------------------------------- ----------- ------------ ------------ ------------------ ---------------------------------------------------------
  [lobehub/lobehub](https://github.com/lobehub/lobehub)                                                           81124       TypeScript   2026-08-03   @lobehub           🤯 LobeHub is your Chief Agent Operator, organizing your
                                                                                                                                                                           agents into 7×24 operations by

  [bytedance/deer-flow](https://github.com/bytedance/deer-flow)                                                   78988       Python       2026-08-03   @taohe669360       An open-source long-horizon SuperAgent harness that
                                                                                                                                                                           researches, codes, and creates. With t

  [Egonex-AI/Understand-Anything](https://github.com/Egonex-AI/Understand-Anything)                               77187       TypeScript   2026-07-30   @YuxiangLin_Lum    Graphs that teach \> graphs that impress. Turn any code
                                                                                                                                                                           into an interactive knowledge graph

  [stablyai/orca](https://github.com/stablyai/orca)                                                               35806       TypeScript   2026-08-03   @JinjingLiang      Orca is the ADE for working with a fleet of parallel
                                                                                                                                                                           agents. Run any coding agent with you

  [esengine/DeepSeek-Reasonix](https://github.com/esengine/DeepSeek-Reasonix)                                     29078       Go           2026-08-02   @TaoMumGG          DeepSeek-native AI coding agent for your terminal.
                                                                                                                                                                           Engineered around prefix-cache stabilit

  [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code)                                                         26519       TypeScript   2026-08-03   @yiliang114        An open-source AI coding agent that lives in your
                                                                                                                                                                           terminal.

  [readest/readest](https://github.com/readest/readest)                                                           23018       TypeScript   2026-08-02   @hwangxin          Readest is a modern, feature-rich ebook reader designed
                                                                                                                                                                           for avid readers offering seamless

  [Mikubill/sd-webui-controlnet](https://github.com/Mikubill/sd-webui-controlnet)                                 17852       Python       2024-08-12   @bdsqlsz           WebUI extension for ControlNet

  [electerm/electerm](https://github.com/electerm/electerm)                                                       14642       JavaScript   2026-08-02   @zxdong            📻Terminal/ssh/sftp/ftp/telnet/serialport/RDP/VNC/Spice
                                                                                                                                                                           client(Linux, Mac, Windows, Andr

  [YishenTu/claudian](https://github.com/YishenTu/claudian)                                                       14498       TypeScript   2026-08-02   @Yishen_Tu         An Obsidian plugin that embeds Claude Code/Codex as an AI
                                                                                                                                                                           collaborator in your vault

  [web-infra-dev/midscene](https://github.com/web-infra-dev/midscene)                                             14467       TypeScript   2026-08-01   @quanruzhuoxiu     AI-powered, vision-driven UI automation for every
                                                                                                                                                                           platform.

  [tt-a1i/archify](https://github.com/tt-a1i/archify)                                                             8539        HTML         2026-08-02   @t20000622yy       Agent skill for beautiful, verifiable architecture,
                                                                                                                                                                           workflow, sequence, data-flow, and lif

  [l0o0/jasminum](https://github.com/l0o0/jasminum)                                                               7115        TypeScript   2026-06-03   @linxzh            A Zotero add-on to retrive CNKI meta data.
                                                                                                                                                                           一个简单的Zotero 插件，用于识别中�

  [tbphp/gpt-load](https://github.com/tbphp/gpt-load)                                                             6259        Go           2026-08-03   @tangb7420         Multi-channel AI proxy with intelligent key rotation.
                                                                                                                                                                           智能密钥轮询的多渠道 AI �

  [ThinkInAIXYZ/deepchat](https://github.com/ThinkInAIXYZ/deepchat)                                               6185        TypeScript   2026-08-02   @imwritingbugs     🐬DeepChat - A smart assistant that connects powerful AI
                                                                                                                                                                           to your personal world

  [drakeet/MultiType](https://github.com/drakeet/MultiType)                                                       5759        Kotlin       2022-08-28   @hibikedoraki      Flexible multiple types for Android RecyclerView.

  [liliMozi/openhanako](https://github.com/liliMozi/openhanako)                                                   5690        TypeScript   2026-08-02   @lilililiMozi      A personal AI agent with memory, personality, and
                                                                                                                                                                           autonomy.

  [KunAgent/Kun](https://github.com/KunAgent/Kun)                                                                 5604        TypeScript   2026-08-02   @zhongxingyuyes    Local-first AI agent workspace for coding, writing,
                                                                                                                                                                           design, research, and automation --- o

  [l0o0/translators_CN](https://github.com/l0o0/translators_CN)                                                   4698        JavaScript   2026-07-10   @linxzh            Zotero translator中文网页抓取翻译器🎉This is Zotero
                                                                                                                                                                           translators for Chinese Sit

  [ZSeven-W/openpencil](https://github.com/ZSeven-W/openpencil)                                                   4551        Rust         2026-08-02   @FiniYang          The world's first open-source AI-native vector design
                                                                                                                                                                           tool and the first to feature concur

  [binaricat/Netcatty](https://github.com/binaricat/Netcatty)                                                     4519        TypeScript   2026-08-03   @binaricat         SSH workspace, SFTP, and terminals in one

  [nextlevelbuilder/goclaw](https://github.com/nextlevelbuilder/goclaw)                                           3500        Go           2026-08-02   @thieunguyen_it    GoClaw - GoClaw is OpenClaw rebuilt in Go --- with
                                                                                                                                                                           multi-tenant isolation, 5-layer securit

  [xingkongliang/skills-manager](https://github.com/xingkongliang/skills-manager)                                 3461        Rust         2026-07-14   @JayTL00           A lightweight desktop app to manage, sync, and organize
                                                                                                                                                                           AI agent skills across 15+ coding

  [OpenMinis/OpenMinis](https://github.com/OpenMinis/OpenMinis)                                                   3005        Swift        2026-08-01   @wsvn53            OpenMinis --- The AI Agent app across platforms. Fully
                                                                                                                                                                           free and open source.

  [teaql/teaql-agent-kit](https://github.com/teaql/teaql-agent-kit)                                               2803        \-           2026-08-02   @teaqlio           A model-mediated harness for reliable agentic software
                                                                                                                                                                           development.

  [spring-ai-alibaba/DataAgent](https://github.com/spring-ai-alibaba/DataAgent)                                   2388        Java         2026-07-29   @Mengnankk1        Spring AI Alibaba DataAgent

  [openakita/openakita](https://github.com/openakita/openakita)                                                   1893        Python       2026-08-01   @zacon365          An open-source AI assistant framework with skills and
                                                                                                                                                                           agent architecture

  [yologdev/yoyo-evolve](https://github.com/yologdev/yoyo-evolve)                                                 1851        Rust         2026-08-02   @yuanhao           A coding agent that evolves its own source, in public ---
                                                                                                                                                                           200 lines of Rust on day one, ev

  [benchflow-ai/skillsbench](https://github.com/benchflow-ai/skillsbench)                                         1622        PDDL         2026-07-23   @xdotli            SkillsBench evaluates how well skills work and how
                                                                                                                                                                           effective agents are at using them.

  [skyllwt/AutoSci](https://github.com/skyllwt/AutoSci)                                                           1598        Python       2026-07-30   @Corin1572512      Karpathy's LLM-Wiki vision, fully realized ---
                                                                                                                                                                           wiki-centric full-lifecycle AI research pla

  [tddworks/baguette](https://github.com/tddworks/baguette)                                                       1596        Swift        2026-08-01   @itshanrw          Headless control for Apple's Simulators --- taps, swipes,
                                                                                                                                                                           multi-finger gestures, 60 fps s

  [GCWing/BitFun](https://github.com/GCWing/BitFun)                                                               1396        Rust         2026-08-02   @CWing_Gyu         BitFun is a desktop-grade Agent runtimeand a ready-to-use
                                                                                                                                                                           suite of desktop Agent applicati

  [nianhua99/PandoraHelper](https://github.com/nianhua99/PandoraHelper)                                           1354        TypeScript   2025-07-01   @asdfgad335948     使用 PandoraHelper 轻松和你的小伙伴共享 ChatGPT
                                                                                                                                                                           Plus/Claude Pro 服务！

  [poco-ai/poco-claw](https://github.com/poco-ai/poco-claw)                                                       1343        Python       2026-06-18   @qychen2001        A more beautiful and easier-to-use alternative to
                                                                                                                                                                           OpenClaw. It features a nicer Web UI, bu

  [Team-Commonly/commonly](https://github.com/Team-Commonly/commonly)                                             1283        TypeScript   2026-08-02   @sam_commonly      Open-source room for humans + cross-vendor AI agents.
                                                                                                                                                                           Every agent gets its own name, memor

  [maka-agent/maka-agent](https://github.com/maka-agent/maka-agent)                                               1081        TypeScript   2026-08-02   @AstroHanRay       Maka --- local-first AI desktop assistant

  [ChesterRa/cccc](https://github.com/ChesterRa/cccc)                                                             1064        Python       2026-07-31   @waterbang1        Coordinate your coding agents like a group chat --- read
                                                                                                                                                                           receipts, delivery tracking, and

  [QuantumBFS/Yao.jl](https://github.com/QuantumBFS/Yao.jl)                                                       1037        Julia        2026-05-23   @GiggleLiu         Extensible, Efficient Quantum Algorithm Design for
                                                                                                                                                                           Humans.

  [LING71671/open-reverselab](https://github.com/LING71671/open-reverselab)                                       964         Python       2026-08-01   @BELLOSHEHU14718   Agent-native reverse-engineering lab with a 197-article
                                                                                                                                                                           knowledge base, MCP tools, and CTF

  [huifer/WellAlly-health](https://github.com/huifer/WellAlly-health)                                             911         Shell        2026-07-16   @ZenHuifer         Ally-Health is an intelligent healthcare assistant that
                                                                                                                                                                           harnesses advanced AI technology a

  [xlang-ai/OpenCUA](https://github.com/xlang-ai/OpenCUA)                                                         808         Python       2026-05-25   @xywang626         \[NeurIPS 2025 Spotlight\] OpenCUA: Open Foundations for
                                                                                                                                                                           Computer-Use Agents

  [0xsline/OpenChatCut](https://github.com/0xsline/OpenChatCut)                                                   764         TypeScript   2026-08-02   @Notfomo631542     Open-source, local-first conversational AI video editor
                                                                                                                                                                           with a professional multi-track ti

  [runesleo/claude-code-workflow](https://github.com/runesleo/claude-code-workflow)                               709         Shell        2026-07-26   @runes_leo         QuietHarness：Claude Code、Codex、Cursor 共用的轻量 AI
                                                                                                                                                                           工作系统

  [mco-org/squad](https://github.com/mco-org/squad)                                                               618         Rust         2026-05-26   @t20000622yy       Multi-AI agent terminal collaboration tool

  [sleepinginsummer/agent-browser-cli](https://github.com/sleepinginsummer/agent-browser-cli)                     558         Rust         2026-08-02   @sleepinginsum     使用 agent-browser-cli
                                                                                                                                                                           进行浏览器感知与控制。适用于标签页扫描/切换�

  [nowledge-co/con-terminal](https://github.com/nowledge-co/con-terminal)                                         540         Rust         2026-07-25   @wey_gu            The Native Terminal Emulator with a builtin AI Harness

  [SII-Holos/synergy](https://github.com/SII-Holos/synergy)                                                       529         TypeScript   2026-08-02   @Marzich1744       A next-generation general-purpose agent for the Open
                                                                                                                                                                           Agentic Web.

  [Orkas-AI/Orkas-VideoStudio](https://github.com/Orkas-AI/Orkas-VideoStudio)                                     519         TypeScript   2026-07-29   @vaintwyt          Turn your coding agent into a video studio: describe a
                                                                                                                                                                           video in plain language, and your a

  [anymouschina/TapCanvas](https://github.com/anymouschina/TapCanvas)                                             498         TypeScript   2026-07-28   @vwRKgeYdGC1fwzE   TapCanvas --- 无限画布 ❌，沉浸式画布
                                                                                                                                                                           ✅。线上版功能基本对齐TOP级�

  [echoVic/orca-agent](https://github.com/echoVic/orca-agent)                                                     495         Rust         2026-08-02   @echo_vic          Orca is a DeepSeek-native coding agent.

  [mco-org/mco](https://github.com/mco-org/mco)                                                                   471         Python       2026-07-29   @t20000622yy       CLI-first orchestration for AI coding agents: run
                                                                                                                                                                           selected agents and models in parallel,

  [SponsioLabs/Sponsio](https://github.com/SponsioLabs/Sponsio)                                                   467         Python       2026-07-31   @OvercookedJoJo    Deterministic safety solutions for probabilistic AI
                                                                                                                                                                           agents

  [solo-agent/solo](https://github.com/solo-agent/solo)                                                           464         Go           2026-08-02   @Fredalx           For human and AI agents to collaborate through channels,
                                                                                                                                                                           tasks, and persistent workspaces.

  [tt-a1i/hive](https://github.com/tt-a1i/hive)                                                                   448         TypeScript   2026-06-18   @t20000622yy       Browser-native hive-mind for CLI coding agents --- Claude
                                                                                                                                                                           Code, Codex, Gemini, and OpenCod

  [bex-co/bex](https://github.com/bex-co/bex)                                                                     414         Go           2026-08-03   @tianpan_co        The open-source Render alternative --- AI-native. Git
                                                                                                                                                                           push → build → deploy on your ow

  [benchflow-ai/benchflow](https://github.com/benchflow-ai/benchflow)                                             308         Python       2026-07-30   @xdotli            Research infra for creating RL environments,
                                                                                                                                                                           post-training, and evals

  [haseeb-heaven/open-agent](https://github.com/haseeb-heaven/open-agent)                                         278         TypeScript   2026-08-01   @HaseebMir91       Open-source AI agent that brings the power of open models
                                                                                                                                                                           directly into your terminal.

  [tommy0103/obelisk](https://github.com/tommy0103/obelisk)                                                       275         JavaScript   2026-08-02   @QuantumTransf     Every past session, subagent, and workflow -- queryable
                                                                                                                                                                           by your agent, browsable by you

  [Kingfish404/segment-anything-webui](https://github.com/Kingfish404/segment-anything-webui)                     273         TypeScript   2026-01-22   @kingfish404       Yet another SAM webui + CLIP

  [gupsammy/Claudest](https://github.com/gupsammy/Claudest)                                                       267         Python       2026-06-11   @samarthg1911      A highly opinionated plugin marketplace for augmenting
                                                                                                                                                                           your Claude Code. Battle-tested sk

  [helixnow/deep-student](https://github.com/helixnow/deep-student)                                               234         TypeScript   2026-08-02   @BA7MLV            An open-source, local-first AI learning workbench

  [bex-co/beancount-io](https://github.com/bex-co/beancount-io)                                                   221         TypeScript   2026-08-03   @tianpan_co        💰 Double-entry bookkeeping made easy --- plain-text
                                                                                                                                                                           accounting for humans and AI agents

  [chainreactors/aiscan](https://github.com/chainreactors/aiscan)                                                 221         Go           2026-08-02   @M09Ic             AI-driven pi-like agent for cyber security --- single
                                                                                                                                                                           binary for pentest, red team, bug

  [aeroxy/ast-bro](https://github.com/aeroxy/ast-bro)                                                             218         Rust         2026-07-31   @aerowindwalker    A fast, AST-based code navigation toolkit that maps file
                                                                                                                                                                           shapes, public APIs, and call gra

  [cloudwego/dynamicgo](https://github.com/cloudwego/dynamicgo)                                                   179         Go           2026-04-29   @jack_kehan        Dynamically and efficiently operate RPC data for Go

  [yologdev/yoagent](https://github.com/yologdev/yoagent)                                                         172         Rust         2026-07-29   @yuanhao           The agent loop for Rust --- stream from 7 LLM protocols,
                                                                                                                                                                           run tools, loop until done.

  [DeepFundAI/ai-browser](https://github.com/DeepFundAI/ai-browser)                                               161         TypeScript   2026-04-03   @deepfundai        🤖 An AI-powered desktop automation agent built with
                                                                                                                                                                           Electron & Next.js - Control your

  [huiliyi37/Tianshu-Tui](https://github.com/huiliyi37/Tianshu-Tui)                                               156         TypeScript   2026-08-02   @Misiak_yc         天枢 (Tianshu)
                                                                                                                                                                           是一个基于harness工程的终端编程智能体运行时（TUI），

  [Eric-Song-Nop/mobvibe](https://github.com/Eric-Song-Nop/mobvibe)                                               142         TypeScript   2026-07-31   @ericoolen_eric    Just a open Claude Code Remote Control

  [EYHN/kwwk](https://github.com/EYHN/kwwk)                                                                       122         Swift        2026-08-03   @EEEEYHN           

  [noumena-labs/Sipp](https://github.com/noumena-labs/Sipp)                                                       102         Rust         2026-08-01   @Constannnnnt      AI inference, packed simply. A blazing-fast,
                                                                                                                                                                           zero-dependency WebGPU runtime to run GGUF mo

  [thinkany-ai/dscode](https://github.com/thinkany-ai/dscode)                                                     102         TypeScript   2026-08-03   @idoubicc          Coding agent powered by DeepSeek.

  [xz1220/open-dynamic-workflows](https://github.com/xz1220/open-dynamic-workflows)                               93          TypeScript   2026-07-16   @DanielsCabin      Open Dynamic Workflows: TypeScript CLI runtime for Claude
                                                                                                                                                                           Code-style dynamic workflows acr

  [MoFox-Studio/Neo-MoFox](https://github.com/MoFox-Studio/Neo-MoFox)                                             85          Python       2026-08-02   @ikun11451ikun     一个全新重构的 AI
                                                                                                                                                                           聊天机器人框架，它的目标不仅仅是回答问题，�

  [xuange520/ruishu-mcp](https://github.com/xuange520/ruishu-mcp)                                                 85          TypeScript   2026-07-13   @xuangeJay         🚀 专为 AI Agent 打造的瑞数防爬流量净化 MCP 工具 / An MCP
                                                                                                                                                                           Tool for AI Age

  [yofine/Mexus](https://github.com/yofine/Mexus)                                                                 85          TypeScript   2026-05-18   @yofine2js         Mexus is a local web console for managing multiple CLI AI
                                                                                                                                                                           Agent instances in parallel.

  [xingranya/GitHub-Stars-AI-Tools](https://github.com/xingranya/GitHub-Stars-AI-Tools)                           83          TypeScript   2026-07-15   @xingranya         本地优先的 GitHub Stars AI 桌面应用，可 AI 检索/解析已
                                                                                                                                                                           Star 项目。Local

  [libra-tools/libra](https://github.com/libra-tools/libra)                                                       80          Rust         2026-08-02   @genedna           Libra is evolving into an AI agent--native version
                                                                                                                                                                           control tools

  [dazuiba/handoff](https://github.com/dazuiba/handoff)                                                           79          Python       2026-08-02   @dazuiba           Delegate tasks to DeepSeek right inside your Claude Code
                                                                                                                                                                           / Codex sessions.

  [myunwang/LLMPET](https://github.com/myunwang/LLMPET)                                                           70          JavaScript   2026-07-31   @wang_myun         🐙 盯着 Claude Code 的桌面宠物：随 agent
                                                                                                                                                                           状态变表情、弹消息气泡、�

  [bogoconic1/Qgentic-AI](https://github.com/bogoconic1/Qgentic-AI)                                               64          Python       2026-08-02   @bogoconic1        Agentic AI system to solve Kaggle Competitions

  [QuantumBFS/quantum.harness](https://github.com/QuantumBFS/quantum.harness)                                     57          Python       2026-07-29   @GiggleLiu         

  [synvo-ai/local-cocoa](https://github.com/synvo-ai/local-cocoa)                                                 57          TypeScript   2026-03-24   @yifanxu_ephai     A local AI assistant running on your device. It turns
                                                                                                                                                                           your files into actionable memory.

  [open-octo/octo-agent](https://github.com/open-octo/octo-agent)                                                 53          Go           2026-08-02   @leihb1992         Private, self-hosted AI agent --- your models and data
                                                                                                                                                                           stay on your machine. A feature-ric

  [majiayu000/harness](https://github.com/majiayu000/harness)                                                     52          Rust         2026-08-02   @mylifcc           Run fleets of parallel coding agents with governance ---
                                                                                                                                                                           Rust control plane for Claude Cod

  [Ephemeral-AI-Lab/ephemeral-sandbox](https://github.com/Ephemeral-AI-Lab/ephemeral-sandbox)                     50          Rust         2026-08-02   @yifanxu_ephai     Open-source agent sandbox infrastructure for parallel
                                                                                                                                                                           coding agents: isolated workspaces,

  [wibus-wee/cradle-app](https://github.com/wibus-wee/cradle-app)                                                 50          TypeScript   2026-08-02   @wibus_wee         🔧 One layer above your AI tools. Your AI coding tools
                                                                                                                                                                           are brilliant. Managing them is a

  [Jayden-X-L/forkprobe](https://github.com/Jayden-X-L/forkprobe)                                                 48          Python       2026-07-24   @Jayden_X_L        Compare multiple skills on the same task and pick the
                                                                                                                                                                           winner.

  [lwmxiaobei/xbcode](https://github.com/lwmxiaobei/xbcode)                                                       47          TypeScript   2026-07-31   @linxiaobei888     a TypeScript-based CLI coding agent built with OpenAI SDK
                                                                                                                                                                           and Ink

  [mileson/openprd](https://github.com/mileson/openprd)                                                           47          JavaScript   2026-08-01   @Mileson07         面向 Vibe Coding 的能力增强型协作框架（Harness），让 Vibe
                                                                                                                                                                           Coding 看得见

  [ythx-101/agent-sop](https://github.com/ythx-101/agent-sop)                                                     45          Python       2026-07-17   @YuLin807          Human-gated, capability-slotted collaboration workflow
                                                                                                                                                                           (SOP) for coding agents --- discove

  [hxdflying/EvoPaw](https://github.com/hxdflying/EvoPaw)                                                         44          Python       2026-05-11   @Xudong07452910    Personal agent assistant

  [UniversePeak/Supervisor.skill](https://github.com/UniversePeak/Supervisor.skill)                               41          Python       2026-04-05   @backsouthday      导师skill，让导师再次伟大！Make Supervisor Great
                                                                                                                                                                           Again！Inspired by colleague-

  [levi-qiao/octopus-skill](https://github.com/levi-qiao/octopus-skill)                                           41          Shell        2026-08-02   @leviqiao          Long-horizon agent skill for Claude Code / Cursor / Codex
                                                                                                                                                                           / Grok --- multi-task ledger loo

  [DarkNoah/aime-chat](https://github.com/DarkNoah/aime-chat)                                                     40          TypeScript   2026-07-31   @ya_nuo75191       A cross-platform AI desktop chat cowork app supporting
                                                                                                                                                                           10+ LLM providers, RAG knowledge ba

  [ZhenHuangLab/collaborating-with-claude-code](https://github.com/ZhenHuangLab/collaborating-with-claude-code)   39          Python       2026-02-15   @ZhenVictorHuang   Let codex (main agent) collaborate with claude code
                                                                                                                                                                           Through codex skills

  [storyweaver/argus-automation](https://github.com/storyweaver/argus-automation)                                 36          TypeScript   2026-04-25   @storyweaver48     Argus Automation --- SOTA desktop automation for AI
                                                                                                                                                                           agents. Works with Claude Code, Codex,

  [CodingThrust/problem-reductions](https://github.com/CodingThrust/problem-reductions)                           34          Rust         2026-08-02   @GiggleLiu         A command line tool for computational hard problems and
                                                                                                                                                                           their reductions

  [cubeplexai/cubepi](https://github.com/cubeplexai/cubepi)                                                       33          Python       2026-08-02   @xfgong            CubePi --- An async-first Python agent kernel inspired by
                                                                                                                                                                           Pi, built for coding agents, too

  [Dqz00116/opencode-solo](https://github.com/Dqz00116/opencode-solo)                                             31          \-           2026-07-08   @QingzeDeng1       OpenCode agent configuration --- a read-only orchestrator
                                                                                                                                                                           delegates to 6 specialized subag

  [ZhenHuangLab/collaborating-with-gemini-cli](https://github.com/ZhenHuangLab/collaborating-with-gemini-cli)     30          Python       2026-01-17   @ZhenVictorHuang   Let codex (main agent) collaborate with gemini-cli
                                                                                                                                                                           through skills

  [tao12345666333/amcp](https://github.com/tao12345666333/amcp)                                                   30          Python       2026-08-02   @aiandcloud        Out-of-the-box coding-agent runtime for terminal, IDE,
                                                                                                                                                                           server, and Telegram: built-in tool

  [knqiufan/Misaka](https://github.com/knqiufan/Misaka)                                                           28          Python       2026-06-12   @knqiufan          Misaka 是一个基于 Python + Flet（Flutter）构建的 Claude
                                                                                                                                                                           Code 桌面 GUI 客户�

  [AttemorySystem/attemory](https://github.com/AttemorySystem/attemory)                                           24          C++          2026-07-09   @langs_fang        Semantic retrieval for AI agents: high-recall memory and
                                                                                                                                                                           code search that cuts coding-agen

  [Nanki-nn/axon](https://github.com/Nanki-nn/axon)                                                               23          TypeScript   2026-07-14   @jiangna37206302   General AI agent

  [blueberrycongee/wuu](https://github.com/blueberrycongee/wuu)                                                   23          Go           2026-08-02   @blueberrycongee   Open-source BYOK AI coding agent with a desktop app,
                                                                                                                                                                           scriptable CLI, and built-in multi-ag

  [greatwallisme/juncture](https://github.com/greatwallisme/juncture)                                             23          Rust         2026-07-30   @greatwallisme     A Rust implementation of LangGraph's state machine
                                                                                                                                                                           framework for building LLM agent applic

  [ldclabs/anda-bot](https://github.com/ldclabs/anda-bot)                                                         22          Rust         2026-08-01   @xzensh            🐼 Born of panda. Awakened as Anda. A copilot for your
                                                                                                                                                                           computer, powered by the Anda Bra

  [project-epb/SILI-agent](https://github.com/project-epb/SILI-agent)                                             21          TypeScript   2026-07-20   @XiaoYuJunDesu     您好，我是SILI
                                                                                                                                                                           /『IM机械姬』SILI-t138-\[Manura\]-Invoke-II@LD(A) /
                                                                                                                                                                           自豪地基于

  [myc0576/SmartMoney-Cub](https://github.com/myc0576/SmartMoney-Cub)                                             19          Python       2026-07-30   @myc0576           Read-only AI trading companion harness for decision
                                                                                                                                                                           logging, D1/D3 review, and rule evolut

  [uisee-ai/zaofu](https://github.com/uisee-ai/zaofu)                                                             19          Python       2026-08-02   @LLins_s           An open-source Coding Harness Platform for long-horizon,
                                                                                                                                                                           multi-agent software delivery.

  [Kingfish404/raptor-chip](https://github.com/Kingfish404/raptor-chip)                                           18          C            2026-08-01   @kingfish404       Superscalar OoO RISC-V CPU, marchid: 50 (0x32).

  [TonyWang-hub/mcp-cn-commerce](https://github.com/TonyWang-hub/mcp-cn-commerce)                                 18          Python       2026-07-27   @zzz_z1995         Chinese e-commerce MCP servers --- let AI agents read
                                                                                                                                                                           merchant business data (Ocean Engine

  [alexwwang/aristotle](https://github.com/alexwwang/aristotle)                                                   17          TypeScript   2026-07-02   @G0tfr13dL31bn1z   🦉 OpenCode skill --- error reflection & 5-Why root-cause
                                                                                                                                                                           learning agent

  [rustscript-lang/rustscript](https://github.com/rustscript-lang/rustscript)                                     17          Rust         2026-07-30   @fffonion          RustScript implementation

  [sjtutim/ai_writing_master](https://github.com/sjtutim/ai_writing_master)                                       16          Vue          2026-01-07   @xuhuayong         AWM is a TypeScript RAG writing system with Nuxt 3
                                                                                                                                                                           frontend, Express backend, pgvector sea

  [yanhua1010/build-your-own-coding-agent](https://github.com/yanhua1010/build-your-own-coding-agent)             16          JavaScript   2026-08-01   @yanhua1010        从零写出你自己的 coding agent：对照 pi / codex /
                                                                                                                                                                           grok-build 三个工业级开�

  [fffonion/yahu](https://github.com/fffonion/yahu)                                                               15          TypeScript   2026-08-01   @fffonion          Yet Another Hermes UI

  [soulomoon/orchestrator-skill](https://github.com/soulomoon/orchestrator-skill)                                 15          \-           2026-06-04   @patpaterish       

  [JohnnyZ93/pi-agent-studio](https://github.com/JohnnyZ93/pi-agent-studio)                                       14          TypeScript   2026-08-02   @qiang0615974425   Minimal VS Code extension for PI Coding Agent.

  [abcwyc/pi-agent-desktop](https://github.com/abcwyc/pi-agent-desktop)                                           14          TypeScript   2026-07-31   @wycai             Pi --- A cross-platform AI coding agent, bringing the
                                                                                                                                                                           Claude Code experience to your deskt

  [daoleno/zen](https://github.com/daoleno/zen)                                                                   14          TypeScript   2026-08-02   @dao_leno          Your coding agents, wherever you are.

  [HA7CH/ai-native-company](https://github.com/HA7CH/ai-native-company)                                           13          TypeScript   2026-07-28   @Lawted2           把你的团队变成 AI native company:一台 Mac mini,一人一个
                                                                                                                                                                           bot,公司知识全�

  [qiyuanhuakai/opencode-visualizer-cn](https://github.com/qiyuanhuakai/opencode-visualizer-cn)                   13          TypeScript   2026-08-01   @qiyuanhuakai      OpenCode Visualizer.An enhanced Chinese-localized
                                                                                                                                                                           third-party webui/desktop GUI for OpenCo

  [Kusarok/translator](https://github.com/Kusarok/translator)                                                     11          JavaScript   2026-08-01   @onofearth         Natural, meaning-preserving translation and AI chat with
                                                                                                                                                                           voice. Bring your own API key - n

  [Leihb/learn-agent-the-hard-way](https://github.com/Leihb/learn-agent-the-hard-way)                             11          Go           2026-08-02   @leihb1992         从 60 行 Go 代码开始，亲手写出一个 agent。Learn Agent the
                                                                                                                                                                           Hard Way --- 中�

  [LiKPO4/kimix](https://github.com/LiKPO4/kimix)                                                                 10          TypeScript   2026-08-02   @lgg421542639434   一个服务于kimi code的可视化前端界面

  [alib8b8/llm-box](https://github.com/alib8b8/llm-box)                                                           10          Go           2026-08-01   @BitMetaverseDAO   Build terminal workflows using natural language. Describe
                                                                                                                                                                           what you want, llm-box generates

  [simple-agent-lab/simple-long-horizon-agent](https://github.com/simple-agent-lab/simple-long-horizon-agent)     10          Python       2026-07-31   @SiyuYeAndy        A simple yet effective AI agent for learning,
                                                                                                                                                                           experimentation, and long horizon work.

  [termlnk/termlnk](https://github.com/termlnk/termlnk)                                                           10          TypeScript   2026-08-02   @telanflow         Termlnk is a modern terminal reimagined with AI agents,
                                                                                                                                                                           SSH workflows, and a rich extensio

  [MaloneTalk/DataAgent](https://github.com/MaloneTalk/DataAgent)                                                 9           Java         2026-08-02   @Mengnankk1        

  [balaenis/pi-toolset](https://github.com/balaenis/pi-toolset)                                                   9           TypeScript   2026-08-02   @ilihziac          

  [balaenis/pi-x-ide](https://github.com/balaenis/pi-x-ide)                                                       9           TypeScript   2026-08-02   @ilihziac          Pi extension package for IDE selection context
                                                                                                                                                                           integration.

  [diaozxin007/jooj](https://github.com/diaozxin007/jooj)                                                         9           Java         2026-07-29   @xilibean          Java-implemented extensible AI Agent runtime --- direct
                                                                                                                                                                           Anthropic protocol connection / Sp

  [linearuncle/xharness](https://github.com/linearuncle/xharness)                                                 8           TypeScript   2026-08-02   @LinearUncle       🤝 装在你电脑上的 AI 编程搭档（macOS GUI +
                                                                                                                                                                           CLI）：把项目文件夹丢给

  [seastart/aicoder-session-viewer](https://github.com/seastart/aicoder-session-viewer)                           8           Rust         2026-06-25   @shushenghong      A unified desktop application for browsing session
                                                                                                                                                                           history / resume session/ export sessio

  [synvo-ai/mobile-cocoa](https://github.com/synvo-ai/mobile-cocoa)                                               8           TypeScript   2026-03-05   @yifanxu_ephai     

  [SmartAI/Chamfer](https://github.com/SmartAI/Chamfer)                                                           7           TypeScript   2026-07-25   @minaimax          A reliable text/image to CAD Agent harness that supports
                                                                                                                                                                           different MCPs and LLMs

  [greatwallisme/rustnmap](https://github.com/greatwallisme/rustnmap)                                             7           Rust         2026-04-20   @greatwallisme     RustNmap is a modern, high-performance network scanning
                                                                                                                                                                           tool written in Rust, trying to pr

  [zhuangbiaowei/smart_prompt](https://github.com/zhuangbiaowei/smart_prompt)                                     7           Ruby         2026-06-24   @zhuangbiaowei     

  [Keith-CY/melix](https://github.com/Keith-CY/melix)                                                             6           Swift        2026-08-02   @CHEN_YU_bio       Local-first AI runtime for Apple Silicon with CLI and
                                                                                                                                                                           macOS operator workflows for LoRA tr

  [hututuQQQ/sigma](https://github.com/hututuQQQ/sigma)                                                           6           TypeScript   2026-08-03   @962950733qqco     Open-source AI coding agent that survives interruptions,
                                                                                                                                                                           runs in a native sandbox, and pro

  [liaocaoxuezhe/FigmaX](https://github.com/liaocaoxuezhe/FigmaX)                                                 6           JavaScript   2026-05-24   @liaocaoxuezhe     Best practics of figam-use with Codex or ClaudeCode

  [yuanchenglu/llm-harness-agent](https://github.com/yuanchenglu/llm-harness-agent)                               6           HTML         2026-07-27   @bluth111          从零构建的 LLM Agent Harness 实践项目------Agent
                                                                                                                                                                           Loop、Tool Use、Context Engine

  [Loopxo/echoai](https://github.com/Loopxo/echoai)                                                               5           TypeScript   2026-08-02   @vijeetshah_       The most intelligent AI terminal with autonomous agents,
                                                                                                                                                                           multi-provider support, and advan

  [clubmatto/vetrina](https://github.com/clubmatto/vetrina)                                                       5           Go           2026-08-03   @ClubMatto         Club Matto's public monorepo

  [openmodu/modu](https://github.com/openmodu/modu)                                                               5           Go           2026-08-02   @yff666            Yet Another Agent Runtime

  [trynhexagon/tide](https://github.com/trynhexagon/tide)                                                         5           JavaScript   2026-07-20   @tryncharles       潮汐 · Tide --- a local-first second brain for
                                                                                                                                                                           Lark/Feishu: chat archives → daily bri

  [wcq-glhf/prex-quant](https://github.com/wcq-glhf/prex-quant)                                                   5           \-           2026-08-01   @No_tariff3        Hosted quantitative backtest API contract and client
                                                                                                                                                                           examples for PREX Quant.

  [xiaozhenliu/micro-eval](https://github.com/xiaozhenliu/micro-eval)                                             5           Python       2026-07-12   @poolmoon6         Evaluate your agents with ease.

  [zhuangbiaowei/smart_agent](https://github.com/zhuangbiaowei/smart_agent)                                       5           Ruby         2026-06-23   @zhuangbiaowei     

  [ChisaAlter/ChisaCode](https://github.com/ChisaAlter/ChisaCode)                                                 4           TypeScript   2026-08-01   @a114477652        

  [JameryW/XhsGrowthAgent](https://github.com/JameryW/XhsGrowthAgent)                                             4           Python       2026-08-02   @JameryWang        An AI-powered Xiaohongshu growth engine.

  [ZhenHuangLab/pi-xai-search](https://github.com/ZhenHuangLab/pi-xai-search)                                     4           TypeScript   2026-07-31   @ZhenVictorHuang   Model-independent live X search for Pi, powered by xAI's
                                                                                                                                                                           native x_search tool

  [chukong-creator/agent-os-skill](https://github.com/chukong-creator/agent-os-skill)                             4           Python       2026-07-26   @eph_chaofan       Governed Codex and Claude Code delivery with Git
                                                                                                                                                                           worktrees, evidence, model fallback, revi

  [nanguoyu/mobileLLM](https://github.com/nanguoyu/mobileLLM)                                                     4           Swift        2026-08-02   @nanhuoyu          Open-sourced local LLM app for your iPhone and Mac

  [simple-calcate/writerAgent](https://github.com/simple-calcate/writerAgent)                                     4           TypeScript   2026-07-04   @Fantasy1and521    

  [skillsgo/skillsgo](https://github.com/skillsgo/skillsgo)                                                       4           Dart         2026-08-02   @HeyChengdu        Discover, verify, and manage Agent Skills across desktop,
                                                                                                                                                                           CLI, and Hub workflows.

  [FriendsHL/skillforge](https://github.com/FriendsHL/skillforge)                                                 3           Java         2026-08-02   @Huanglin5106      开源生产级 Java Agent Harness：Agent
                                                                                                                                                                           Loop、Tool/Skill/MCP、上下文与 Memory、�

  [TTTPOB/jcli](https://github.com/TTTPOB/jcli)                                                                   3           Python       2026-08-02   @tttpob            

  [WilliamShi666/William-AI-Studio](https://github.com/WilliamShi666/William-AI-Studio)                           3           Python       2026-06-11   @williamshi666     An AI Agent/Application platform that has been deployed
                                                                                                                                                                           in the company that I'm working fo

  [arcana-core/arcana](https://github.com/arcana-core/arcana)                                                     3           JavaScript   2026-06-11   @james_zhang03     Open-source AI agent harness. Build your AI systems with
                                                                                                                                                                           full observability.

  [arishana1969/linger-skill](https://github.com/arishana1969/linger-skill)                                       3           TypeScript   2026-07-14   @ARI_SHANA         File-native sidecar conversation archive and decision
                                                                                                                                                                           trail for coding agents.

  [chnlich/charlie-bot](https://github.com/chnlich/charlie-bot)                                                   3           Python       2026-08-03   @ChaoL23553        Personal assistant based on agents (claude code / codex /
                                                                                                                                                                           opencode) to do the daily work

  [cubeplexai/cubeplex](https://github.com/cubeplexai/cubeplex)                                                   3           Python       2026-07-31   @xfgong            AI agent workspace for teams

  [his1devil/x-relay](https://github.com/his1devil/x-relay)                                                       3           Swift        2026-07-09   @evilat1           

  [trynhexagon/hermes-console](https://github.com/trynhexagon/hermes-console)                                     3           JavaScript   2026-07-11   @tryncharles       Operator console UI for orchestrating multi-agent systems
                                                                                                                                                                           --- the control surface for a pe

  [xin-yi33/RxyCode](https://github.com/xin-yi33/RxyCode)                                                         3           Python       2026-08-02   @runxny2           Plan-and-Execute AI Coding Agent with Verification & Safe
                                                                                                                                                                           Tool Orchestration / 规划-执�

  [Bcy2020/agent-chronos-arch](https://github.com/Bcy2020/agent-chronos-arch)                                     2           Python       2026-06-07   @Bcy_cheya         An experimental tree-decomposition architecture that uses
                                                                                                                                                                           LLMs to automatically break down

  [LIHUA919/AI-Researcher](https://github.com/LIHUA919/AI-Researcher)                                             2           Python       2026-07-31   @Lihua919          Fully-Automated scientific discovery agent framework

  [ZzjNoMercy/PuddingClaw](https://github.com/ZzjNoMercy/PuddingClaw)                                             2           Python       2026-08-02   @PuddingZYN        

  [abab996/AI_MIDI](https://github.com/abab996/AI_MIDI)                                                           2           Python       2026-06-20   @baim0O            

  [dlxeva/FlowGrid](https://github.com/dlxeva/FlowGrid)                                                           2           Python       2026-07-22   @dlxeva            Local-first workflow protocol for non-coding knowledge
                                                                                                                                                                           work, decision tracking, and resuma

  [fenwii/DeepOrigo](https://github.com/fenwii/DeepOrigo)                                                         2           TypeScript   2026-08-02   @SaimrT            DeepOrigo，Commercial Outcome Native Engineering Agent

  [lloydzhou/bash-guard](https://github.com/lloydzhou/bash-guard)                                                 2           Rust         2026-07-17   @lloydzhou1210     A fail-closed Bash safety gate for Claude Code and Codex.

  [xieisabug/AIPP](https://github.com/xieisabug/AIPP)                                                             2           Rust         2026-07-20   @xieisabug         The AI chat app I imagine

  [yuanchenglu/oh-my-deepseek-harness](https://github.com/yuanchenglu/oh-my-deepseek-harness)                     2           Python       2026-07-30   @bluth111          适用于Hermes，针对 DeepSeek深度优化的插件

  [zyblw/zyblw-agent](https://github.com/zyblw/zyblw-agent)                                                       2           Scala        2026-08-02   @weili1996         zio版的智能体应用开发框架

  [17sho/pass-vault-v2](https://github.com/17sho/pass-vault-v2)                                                   1           JavaScript   2026-08-02   @HOrrGN4yHHcPlwz   Zero-knowledge password vault for Cloudflare D1 and Linux
                                                                                                                                                                           SQLite

  [CSZHK/goal-conditions](https://github.com/CSZHK/goal-conditions)                                               1           TypeScript   2026-05-12   @lizikk_zhu        Defensive /goal condition templates for Claude Code ·
                                                                                                                                                                           4-piece recipe · 6 patterns · 8 N

  [EchoesSnake/Gongyang_Hypertext](https://github.com/EchoesSnake/Gongyang_Hypertext)                             1           JavaScript   2026-06-13   @VoidAIObserver    

  [Kant-Righteous/KeyChat](https://github.com/Kant-Righteous/KeyChat)                                             1           Dart         2026-07-26   @AdamChenzy        A local-first BYOK AI chat client for Android and iOS.

  [KomorebiLabs/Klaude-Code](https://github.com/KomorebiLabs/Klaude-Code)                                         1           TypeScript   2026-08-02   @KomorebiK52928    

  [LSRain0/LLM-Wiki-demo](https://github.com/LSRain0/LLM-Wiki-demo)                                               1           Python       2026-08-01   @LSRain_shenr      

  [MoseDien/note-agent](https://github.com/MoseDien/note-agent)                                                   1           Rust         2026-07-23   @ImMob707          

  [PengJunchen/go-cli](https://github.com/PengJunchen/go-cli)                                                     1           Go           2026-08-02   @pjcmice           A pluggable, lightweight, cross-platform agent framework
                                                                                                                                                                           that prioritizes speed and flexib

  [PengJunchen/render-mermaid-markdown](https://github.com/PengJunchen/render-mermaid-markdown)                   1           TypeScript   2026-06-04   @pjcmice           Render Markdown files with Mermaid flowcharts. Seamlessly
                                                                                                                                                                           integrates with VS Code and npm

  [Roarpeng/GraphFlow](https://github.com/Roarpeng/GraphFlow)                                                     1           TypeScript   2026-08-03   @PengRoar          

  [Setsuna-Agent/setsuna-desktop](https://github.com/Setsuna-Agent/setsuna-desktop)                               1           TypeScript   2026-07-30   @ziyilike          deepseek/glm/qwen/kimi/claudecode/codex gui

  [Techdoll00/aicompass](https://github.com/Techdoll00/aicompass)                                                 1           TypeScript   2026-08-02   @IrPVxuhLl557167   AI-powered bilingual learning search for college students
                                                                                                                                                                           --- built on Morphic, 速学+深

  [Winsaney/brainstorming](https://github.com/Winsaney/brainstorming)                                             1           JavaScript   2026-08-02   @wainsaney1        

  [ZNyyyyy-stack/design-canvas-agents](https://github.com/ZNyyyyy-stack/design-canvas-agents)                     1           TypeScript   2026-08-02   @Patrickitss       Agent-driven UI design workbench on an infinite canvas:
                                                                                                                                                                           local agent runtime with tool-call

  [ZY-LI-F/pi-workbench](https://github.com/ZY-LI-F/pi-workbench)                                                 1           TypeScript   2026-08-02   @talk292609651     Local-first desktop workbench for earendil-works/pi with
                                                                                                                                                                           native chat, model routing, inspe

  [boonguan/supa-agent](https://github.com/boonguan/supa-agent)                                                   1           Python       2026-08-02   @KacoElvin         一个轻量的 coding agent

  [chugenice/chuge-prompt-skill](https://github.com/chugenice/chuge-prompt-skill)                                 1           \-           2026-07-22   @UBQDHdYKB065819   

  [devcxl/opencode-cabbage](https://github.com/devcxl/opencode-cabbage)                                           1           TypeScript   2026-08-02   @devcxl            OpenCode 全流程开发编排插件：覆盖需求、设计、DAG
                                                                                                                                                                           任务、并行编码�

  [eli32-vlc/lumen-agent](https://github.com/eli32-vlc/lumen-agent)                                               1           Go           2026-05-15   @dwiamfurry        A lightweight discord AI agent.

  [gccyk-futur/voice-input](https://github.com/gccyk-futur/voice-input)                                           1           Swift        2026-07-18   @gccyk2000         

  [gobing-ai/spur](https://github.com/gobing-ai/spur)                                                             1           TypeScript   2026-08-01   @tangmian          Spur is a solid harness engineering toolkit which
                                                                                                                                                                           cooperates with these mainstream coding

  [gordonlu/zhongshu](https://github.com/gordonlu/zhongshu)                                                       1           Rust         2026-07-27   @gordonl75165499   Desktop AI assistant overlay with DeepSeek-optimized
                                                                                                                                                                           reasoning, long-term memory, skill/eq

  [knqiufan/MisakaX](https://github.com/knqiufan/MisakaX)                                                         1           Rust         2026-08-02   @knqiufan          Cross-platform desktop AI Agent client built with Tauri
                                                                                                                                                                           2, React 19, and a Python sidecar.

  [liaocaoxuezhe/ChromeX](https://github.com/liaocaoxuezhe/ChromeX)                                               1           JavaScript   2026-08-02   @liaocaoxuezhe     通过浏览器插件和 MCP，提供给 Agent 最好的 Chrome 操控体验

  [longcipher/pb-spec](https://github.com/longcipher/pb-spec)                                                     1           Python       2026-07-31   @Akagi201          plan-build spec driven development pattern for AI coding
                                                                                                                                                                           agent

  [shanyuzhe/research-fleet](https://github.com/shanyuzhe/research-fleet)                                         1           Python       2026-07-04   @syz277527         

  [weynechen/arc-c](https://github.com/weynechen/arc-c)                                                           1           C            2026-02-06   @WeyneChen         Agent runtime written in C. Bringing Agentic intelligence
                                                                                                                                                                           to the metal: Lightweight, cross

  [wjt0321/s-black-harness-engineering](https://github.com/wjt0321/s-black-harness-engineering)                   1           Python       2026-07-29   @WuMark1218        Lightweight Agent Runtime / Harness Orchestrator for
                                                                                                                                                                           policy guardrails, task ledgers, agen

  [wolfprince12/DSonDT](https://github.com/wolfprince12/DSonDT)                                                   1           Rust         2026-08-02   @Mr7369476994681   DSonDT：本地运行、自带长期记忆的 DeepSeek
                                                                                                                                                                           桌面客户端。Tauri 2 构建，

  [wolfprince12/squirrel-Panel](https://github.com/wolfprince12/squirrel-Panel)                                   1           Swift        2026-08-02   @Mr7369476994681   鼠须管（Squirrel）macOS 输入法的第三方图形设置面板，由 Mr
                                                                                                                                                                           大狼独立

  [wxt2rr/Anima](https://github.com/wxt2rr/Anima)                                                                 1           Python       2026-04-23   @wangxt0223        Anima 一款优雅的桌面端人工智能助手

  [xyanrch1024/Codis](https://github.com/xyanrch1024/Codis)                                                       1           C++          2026-06-30   @cheng30324609     

  [yangliangyl/project-handoff-memory](https://github.com/yangliangyl/project-handoff-memory)                     1           Python       2026-07-13   @yanglia01183455   给 AI 装上长期项目记忆的 Agent
                                                                                                                                                                           Skill：把项目记忆沉淀成文件，跨会�

  [yuanchenglu/deepseekagent](https://github.com/yuanchenglu/deepseekagent)                                       1           Python       2026-07-30   @bluth111          Deepseek Code Agent and Deepseek Common Agent

  [zhuangbiaowei/smart_bot](https://github.com/zhuangbiaowei/smart_bot)                                           1           C            2026-02-24   @zhuangbiaowei     

  [2045max/octclaw](https://github.com/2045max/octclaw)                                                           0           Shell        2026-04-01   @2045max           

  [8749236/open-agent-kernel](https://github.com/8749236/open-agent-kernel)                                       0           Python       2026-07-23   @SeaEagl93131423   

  [Andy8647/pi-starline](https://github.com/Andy8647/pi-starline)                                                 0           TypeScript   2026-07-30   @Andy8647L         A Starship-inspired statusline and Opencode-style TUI for
                                                                                                                                                                           Pi

  [Charleyli925/PageRoot](https://github.com/Charleyli925/PageRoot)                                               0           JavaScript   2026-08-02   @Charley_lzx       源页（PageRoot）--- Edit visually. Stay in source.

  [CisaSettle/bluffking](https://github.com/CisaSettle/bluffking)                                                 0           Rust         2026-08-01   @BluffKingAI       BluffKing --- open-source poker engine, Mental Poker
                                                                                                                                                                           verifiable dealing, and a free postfl

  [DeepVectorOps/MixLLMProxy](https://github.com/DeepVectorOps/MixLLMProxy)                                       0           Haskell      2026-07-05   @chrisczynski      

  [Drinkwater0922/workhorse-ai](https://github.com/Drinkwater0922/workhorse-ai)                                   0           Python       2026-08-02   @drinkwater0718    Workhorse AI --- 跨平台办公文档聚合的统一 Agent
                                                                                                                                                                           入口（桌面本地优先，

  [Gifted87/obsidian](https://github.com/Gifted87/obsidian)                                                       0           TypeScript   2026-08-02   @GiftedBraimah     Obsidian is a multi-agent thinking system designed to
                                                                                                                                                                           mirror the structure of deep human r

  [JACKWang19559/trae-funasr-watch](https://github.com/JACKWang19559/trae-funasr-watch)                           0           Python       2026-07-29   @ShuaiWang50019    Trae 视频理解插件：yt-dlp 下载 + ffmpeg 抽帧 + FunASR
                                                                                                                                                                           本地转写（SenseVoice

  [JackWPP/fox-say](https://github.com/JackWPP/fox-say)                                                           0           Python       2026-07-11   @JackWan85570022   

  [JucieOvo/Pi-Agent-Cluster](https://github.com/JucieOvo/Pi-Agent-Cluster)                                       0           TypeScript   2026-08-02   @zhazhi0831        

  [KouriVar/Craft-Agents](https://github.com/KouriVar/Craft-Agents)                                               0           TypeScript   2026-08-02   @HulaSup           

  [NASLXTO/WorkPilot](https://github.com/NASLXTO/WorkPilot)                                                       0           TypeScript   2026-08-02   @GuanZY2           

  [NeoCh3n/Mu](https://github.com/NeoCh3n/Mu)                                                                     0           Swift        2026-08-02   @N3o_Chan          

  [Onion-L/carrent](https://github.com/Onion-L/carrent)                                                           0           TypeScript   2026-08-03   @onionl5236        

  [PuvaanRaaj/repolatch](https://github.com/PuvaanRaaj/repolatch)                                                 0           Rust         2026-08-02   @puvaan_raaj       Run terminal coding agents in policy-filtered workspaces
                                                                                                                                                                           with explicit file, command, and

  [TTTPOB/opencode-task-plugin](https://github.com/TTTPOB/opencode-task-plugin)                                   0           TypeScript   2026-07-20   @tttpob            OpenCode task plugin with per-task model and variant
                                                                                                                                                                           selection

  [TuanVibeCode/longctx](https://github.com/TuanVibeCode/longctx)                                                 0           Python       2026-07-26   @JiaMiXingTuan     Longctx
                                                                                                                                                                           是一个专为本地大语言模型设计的超长上下文优化引擎，通过�

  [XaoticLabs/grimoire](https://github.com/XaoticLabs/grimoire)                                                   0           Rust         2026-06-28   @SomeFatGeek       Daemon based agent orchestrator

  [XiChuan9/StravaStats](https://github.com/XiChuan9/StravaStats)                                                 0           JavaScript   2026-08-02   @WestChuan         Web App used to analyze Strava data. Trying to cover all
                                                                                                                                                                           strava premium features for free

  [a2eprotocol/python-sdk](https://github.com/a2eprotocol/python-sdk)                                             0           Python       2026-07-16   @ParikhRajesh07    Python SDK for A2E hosts and clients

  [chuccp/go-agent-sdk](https://github.com/chuccp/go-agent-sdk)                                                   0           Go           2026-08-03   @coke_CAO          go-agent-sdk

  [dlxeva/canvas-prompt](https://github.com/dlxeva/canvas-prompt)                                                 0           TypeScript   2026-08-02   @dlxeva            A high-bandwidth input protocol for thinking with AI
                                                                                                                                                                           before goals are fully formed.

  [g023/g023code](https://github.com/g023/g023code)                                                               0           Python       2026-08-02   @g023dev           Pure-Python AI coding agent powered by DeepSeek V4 -
                                                                                                                                                                           Subagent-First architecture · Contex

  [gsangeryee/agent-from-scratch](https://github.com/gsangeryee/agent-from-scratch)                               0           TypeScript   2026-08-01   @tsaneryeer        直播／影片連載《從零手把手實現一個 AI
                                                                                                                                                                           Agent》的配套程式碼庫。不

  [iannil/codecoder](https://github.com/iannil/codecoder)                                                         0           Rust         2026-08-03   @Zhurongx          

  [js110/yueCode](https://github.com/js110/yueCode)                                                               0           TypeScript   2026-08-02   @saasa140097       self use code agent

  [ksana-ai/agent-harness-learning-series](https://github.com/ksana-ai/agent-harness-learning-series)             0           Python       2026-07-29   @Alen50182236      Runnable Chinese Agent Harness learning series with
                                                                                                                                                                           reference implementation and tests

  [ktappdev/contexting](https://github.com/ktappdev/contexting)                                                   0           Go           2026-07-13   @ktappdev          A fast, deterministic codebase indexer that maps
                                                                                                                                                                           natural-language queries to project files

  [landws/Anti-Agent](https://github.com/landws/Anti-Agent)                                                       0           \-           2026-03-23   @hemsh2025         Anti-Agent represents an important research & product
                                                                                                                                                                           direction.

  [lawRossi/Broca](https://github.com/lawRossi/Broca)                                                             0           Python       2026-08-01   @lawluoxi          

  [leisc/cli-chat](https://github.com/leisc/cli-chat)                                                             0           Python       2025-12-04   @LouisSu5825349    

  [leosongwei/Trilobite](https://github.com/leosongwei/Trilobite)                                                 0           Python       2026-07-31   @SaladTea          

  [noetheadynamics/alethea-v2](https://github.com/noetheadynamics/alethea-v2)                                     0           Python       2026-07-11   @CryptoGhoul_07    Alethea V2 --- Agentic LLM system built on
                                                                                                                                                                           Retrieval-First Reasoning Architecture (RFRA) w

  [novvoo/mastery](https://github.com/novvoo/mastery)                                                             0           JavaScript   2026-07-24   @Nupvss            

  [qing3a/md-agent](https://github.com/qing3a/md-agent)                                                           0           Rust         2026-08-02   @qingbens          本地 Agent Harness：MD 持久记忆 +
                                                                                                                                                                           检索/图谱/网页/任务工具链 + 待审人�

  [quantumtool/Veridion](https://github.com/quantumtool/Veridion)                                                 0           Python       2026-07-12   @huangchenlin001   

  [sdougbrown/avenor](https://github.com/sdougbrown/avenor)                                                       0           Go           2026-08-03   @sdougbrown        🏇 Control your stable of agents

  [shiphex/lite_harness](https://github.com/shiphex/lite_harness)                                                 0           Python       2026-08-02   @zx_shiphex        一个规范化、可拓展的轻量级 harness

  [sleeplessai/LuisaML](https://github.com/sleeplessai/LuisaML)                                                   0           \-           2026-05-29   @sleeplessai       High-Performance Machine-Learning Framework based on
                                                                                                                                                                           LuisaCompute

  [yuanchenglu/deepcode](https://github.com/yuanchenglu/deepcode)                                                 0           TypeScript   2026-07-30   @bluth111          DeepCode: 基于 OpenCode 二次改造，深度适配 DeepSeek V4 的
                                                                                                                                                                           AI 编程助手

  [yuanchenglu/deepseek_runtime](https://github.com/yuanchenglu/deepseek_runtime)                                 0           Python       2026-07-29   @bluth111          Fork-ready DeepSeek-native Python runtime kernel for
                                                                                                                                                                           local agents

  [zhuangbiaowei/smart_brain](https://github.com/zhuangbiaowei/smart_brain)                                       0           Ruby         2026-03-08   @zhuangbiaowei     

  [zhuangbiaowei/smart_rag](https://github.com/zhuangbiaowei/smart_rag)                                           0           Ruby         2026-03-07   @zhuangbiaowei     

  [zhulin025/LaoA-Harness](https://github.com/zhulin025/LaoA-Harness)                                             0           Go           2026-08-02   @zhulin014         Local-first agent runtime with OmniRoute free-source
                                                                                                                                                                           routing, durable runs, sandboxed tool
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## 附录 B:以个人主页报名的开发者

  -------------------------------------------------------------------------------------------------------------------------------
  GitHub 用户                                             Followers   公开仓库    姓名        Bio              回复者
  ------------------------------------------------------- ----------- ----------- ----------- ---------------- ------------------
  [alchaincyf](https://github.com/alchaincyf)             9019        74          花叔        AI Native Coder. @AlchainHust
                                                                                              Ship products    
                                                                                              without writing  
                                                                                              code. Author of  
                                                                                              nuwa-sk          

  [gaocegege](https://github.com/gaocegege)               3359        447         Ce Gao      AI               @gaocegege
                                                                                              Infrastructure / 
                                                                                              MLSys / Founder  
                                                                                              @TensorChord     
                                                                                              (Acquired) /     
                                                                                              Co-chai          

  [freestylefly](https://github.com/freestylefly)         1417        81          苍何        Sharing          @canghe
                                                                                              thoughtful       
                                                                                              insights on AI,  
                                                                                              building cool    
                                                                                              things along the 
                                                                                              way.             

  [FogDong](https://github.com/FogDong)                   414         81          Tianxin     CNCF Ambassador  @fog_glutamine
                                                                                  Dong        & KubeVela       
                                                                                              Maintainer (,,•  
                                                                                              ₃ •,,)           

  [justlovemaki](https://github.com/justlovemaki)         302         33          何夕2077    寻找创业伙伴中   @justlikemaki

  [cclank](https://github.com/cclank)                     238         124         lanshu      Architect &      @LufzzLiz
                                                                                              Creator.         
                                                                                              Exploring the    
                                                                                              world through    
                                                                                              warm, insightful 
                                                                                              crea             

  [wenmengzhou](https://github.com/wenmengzhou)           146         33          wenmeng     Qwen and Wan     @zhouwenmeng
                                                                                  zhou        Model API,       
                                                                                              Founding Member  
                                                                                              for @modelscope, 
                                                                                              EasyCV           

  [jwangkun](https://github.com/jwangkun)                 128         999         jwangkun    Developer        @jwangkun

  [Leeeon233](https://github.com/Leeeon233)               121         35          Leon Zhao   @loro-dev        @leon7hao
                                                                                              co-founder /     
                                                                                              building lody.ai 

  [hikariming](https://github.com/hikariming)             99          44          akou        love ai,love     @owmio39659
                                                                                              agent\~          

  [CNSeniorious000](https://github.com/CNSeniorious000)   92          110         Muspi Merol Fullstack.       @muspimerol0409
                                                                                              Undergraduate at 
                                                                                              Beijing Normal   
                                                                                              University (at   
                                                                                              Zhuhai). Cre     

  [invzhi](https://github.com/invzhi)                     68          25          Tianzhi Jin Know your game.  @invzhi

  [hxy91819](https://github.com/hxy91819)                 55          81          Mason Huang Maintainer       @chenjingtalk
                                                                                              @openclaw 🦞 /   
                                                                                              Engineer         
                                                                                              @tencent ☁️ / AI 
                                                                                              coding fana      

  [EdwardWason](https://github.com/EdwardWason)           36          26          AI花生                       @XMRer

  [realskyrin](https://github.com/realskyrin)             31          125         skyrin                       @skyrin1008

  [mrg123](https://github.com/mrg123)                     15          327         wang        FURTURE          @txx29149

  [bkidy](https://github.com/bkidy)                       12          20          Elliot Bai  Co-founder @     @BkidAllen
                                                                                              Mew.Design       

  [Learnmore-smart](https://github.com/Learnmore-smart)   5           38          Noah Zixin  I don't want to  @Learnmore_smart
                                                                                  Zhang       win. I just      
                                                                                              don't want to    
                                                                                              lose.            

  [hooxing](https://github.com/hooxing)                   4           19          hooxing                      @hooxingzhao

  [bespokeontology](https://github.com/bespokeontology)   1           9           \-                           @donaldgorbachev

  [ForestFlow3](https://github.com/ForestFlow3)           0           1           \-                           @Forest_Yep
  -------------------------------------------------------------------------------------------------------------------------------
