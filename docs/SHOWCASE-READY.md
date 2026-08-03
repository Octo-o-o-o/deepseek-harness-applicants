# 展示就绪说明

## 数据完整度结论

本 snapshot（`2026-08-03-manual`）已达到**可公开展示**水位：

- 回复、开发者、项目、GitHub 元数据（含 languages / README 摘要 / release，**无 clone**）已齐
- 置信度、角色、赛道、异常表、展示 JSON 包已生成
- `npm run validate` 应通过

## 展示应使用的入口

| 用途 | 路径 |
|------|------|
| 权威档案 | `data/applicants.json` |
| 前端数据包 | `showcase/data/*` |
| 展示站（CF Pages） | `site/`（运行时读 `site/data/*`） |
| 分析报告 | `docs/analysis/` |
| 表格 | `exports/` |

## 展示时务必诚实呈现的缺口

| 缺口 | 数量级 | 处理建议 |
|------|--------|----------|
| 有仓无显式 GH ID | ~100+ | UI 显示「未确认」+ owner hint 可选 |
| 无项目记录 | ~130 | 单独「仅表态」列表或隐藏 |
| GitHub 404 | ~8 | 标红 / 不可点 |
| 无描述 | 仓库本身无 description 且 README 抽不出 | 显示「暂无描述」 |
| unclassified | 剩余关键词无法归类 | 归入「其他」 |
| stars 等 | snapshot | 页脚标注采集时间 |

## 不要做的

- 不要把 repo owner 自动显示成报名者 GitHub（除非 `identity_confidence=explicit`）
- 不要暗示官方录取
- 不要把 bot 排行帖当成报名作品
