# 展示站（Cloudflare Pages）

面向人类访客的轻量档案网站：排行榜、赛道切换、项目 / 开发者检索。  
**纯静态**（HTML + CSS + JS），读取 `site/data/*.json`，无 Node 构建步骤。

## 档案更新日期

**2026 年 8 月 17 日 21:36（北京时间）** — 显示在页面多处。本档案已封存。  
若数据再更新，请同步改 `site/assets/app.js` 顶部的 `DISPLAY_UPDATED_AT`，并重新同步 `site/data/`。

## 本地预览

因浏览器会拦截 `file://` 下的 `fetch`，请起本地静态服务：

```sh
# 在仓库根目录
npx --yes serve site -p 4173
# 打开 http://localhost:4173
```

或：

```sh
python3 -m http.server 4173 --directory site
```

## 数据从哪来

| 路径 | 说明 |
|------|------|
| `site/data/*.json` | 站点运行时读取（由 `showcase/data` 同步） |
| `showcase/data/*` | `npm run prep-showcase` 的派生展示包 |
| `data/applicants.json` | 权威档案（SoT） |

同步命令：

```sh
npm run prep-showcase   # 生成 showcase/data 并复制到 site/data
# 或仅复制：
npm run site:sync
```

## Cloudflare Pages 配置

在 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → 连接本 GitHub 仓库：

| 项 | 建议值 |
|----|--------|
| Production branch | `main` |
| Framework preset | None |
| **Build command** | 留空（或 `npm run site:sync`，可选） |
| **Build output directory** | `site` |
| Root directory | `/`（仓库根） |
| Node version | 不需要（无构建时） |

推送到 `main` 后 Pages 会自动部署。  
Custom Domain 在该 Pages 项目的 **Custom domains** 里添加即可（按你的域名 CNAME 到 `*.pages.dev`）。

### 可选：构建时再同步数据

若希望部署前强制把 `showcase/data` 拷进 `site/data`：

- **Build command**：`npm run site:sync`
- 需保证仓库里已有最新的 `showcase/data`（或在 CI 里先 `prep-showcase`，但后者依赖完整档案数据）。

推荐：**把 `site/data` 一并提交进 Git**，Build command 留空，部署最稳、最快。

## 功能一览

- **总览**：KPI 条、Stars 总榜前十、十八赛道卡片、精选项目、语言/分层/赛道剖面图、诚实缺口
- **排行榜**：全量分页榜单，赛道筛选、DeepSeek 相关开关、Stars / 更新 / 上线排序
- **赛道**：18 类索引页，点击跳转分赛道排行榜
- **项目**：搜索（`/` 快捷聚焦）、语言、赛道、DeepSeek、高相关、分页
- **项目详情**：`#/project/<owner>/<repo>` 独立路由——统计、语言构成、Topics、报名者卡片、README 摘录
- **开发者**：意图 / 身份置信度 / 有无项目筛选、摘录与代表项目
- **开发者详情**：`#/developer/<x-handle>` 独立路由——身份徽章、报名摘录、代表项目
- **关于**：原则与版本信息
- **主题**：深色优先，可切换浅色（`localStorage: dh-theme`）

## 注意

- 文案仅中文（面向中国大陆读者）
- 外链字体未强依赖 Google Fonts，优先系统中文字体，便于国内访问
- 本站不替代仓库内 Markdown 档案与 CSV；AI 分析请直接读 GitHub
