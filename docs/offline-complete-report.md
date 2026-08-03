# 离线补全与定稿报告

## 已完成（全程可无 X API，定稿阶段未再请求 X）

| 项 | 说明 |
|----|------|
| t.co 展开 | 910+ 短链离线解出；残留失效链忽略 |
| 身份抽取 | 显式 GitHub ID / profile URL → 608 人 |
| 项目 metrics | `gh` stars / created / pushed / language / description |
| 分类 | 关键词 + 名称启发式；unclassified 保留诚实空值 |
| 去重 | 同开发者同 URL 合并 |
| 孤儿页清理 | 删除旧 github 文件名页面 27 个 |
| 分析报告 | `docs/analysis/ecosystem-report.md` |
| 榜单 | `docs/analysis/leaderboards.md` |
| 待确认队列 | `docs/analysis/review-queues.md` + CSV |
| 导出 | `exports/applicants.csv` 等 |
| 一致性 | `docs/analysis/consistency-check.json` |

## 故意不做

- 不重拉 X conversation（费额度）
- 不用 repo owner 冒充 `github_username`
- 不自动刷新 stars
- 不把灌水回复强行当 harness 项目

## 复跑

```sh
node scripts/offline-complete.mjs
node scripts/offline-finalize.mjs
```
