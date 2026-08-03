# 完整度终检（展示前）

Snapshot: `2026-08-03-manual` · schema `1.3.0` · validate: **ok**

## 已补齐（可展示）

| 数据 | 水位 |
|------|------|
| X 回复原文 | 1081 |
| 开发者 | 769（页 1:1） |
| 项目行 / 不重复仓 | 726 / 712 |
| 显式 GitHub 账号 | 608 (79%) |
| 项目描述 | 709/726 (~98%) |
| 分类（非 unclassified） | ~708/726（unclassified ~18） |
| GitHub metrics ok | 718/726 |
| languages_top | ~703 |
| readme_excerpt | ~710 |
| latest_release | ~395（其余仓无 release，正常） |
| intent / identity / role | 全覆盖 |
| 展示包 | `showcase/data/*` |

**未 clone 任何仓库代码**；GitHub 侧仅 REST 元数据 + README 摘要 + languages + release。

## 诚实残留（无法也不应硬补）

| 缺口 | 约数 | 原因 | 展示建议 |
|------|-----:|------|----------|
| 有仓无显式 GH ID | 111 | 正文未写 ID；禁止用 owner 冒充 | 标「身份未确认」 |
| 无项目 | 130 | 表态/灌水/仅主页 | 「仅兴趣」或默认不进主列表 |
| GitHub 404 | 8 | 仓不存在或私有 | 禁用链接 |
| 无描述 | 17 | 无 description 且 README 抽不出有效段落 | 「暂无描述」 |
| unclassified | 18 | 无法安全归类 | 归入「其他」 |
| 无 release | ~半仓 | 上游未发 release | 隐藏该字段 |
| 无 languages | 少量 | 空仓/纯文档 | 显示 — |
| bio/background | 几乎空 | 源未提供 | 不展示或用 name |

## 展示入口

1. **前端数据包**：`showcase/data/stats.json` + `featured-projects.json` + `projects.json` + `developers.json`
2. **权威数据**：`data/applicants.json`
3. **说明**：`docs/SHOWCASE-READY.md`、`showcase/README.md`

## 复验

```sh
npm run validate
node -e "console.log(require('./showcase/data/stats.json').totals)"
```
