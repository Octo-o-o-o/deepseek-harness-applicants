# 展示就绪说明

## 数据完整度结论

本 snapshot（`2026-08-03-manual`）已达到**可公开展示**水位：

- 回复、开发者、项目、GitHub 元数据（含 languages / README 摘要 / release，**无 clone**）已齐
- 开发者 GitHub 公开资料（bio / website / company / location）已挂接
- 项目主页 / 文档链接 / 客观简介已尽量从公开字段与 README 抽取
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

| 缺口 | 处理建议 |
|------|----------|
| 有仓无显式 GH ID | UI 显示「未确认」 |
| 无项目记录 | 「仅表态」或隐藏 |
| 无 homepage | 不显示主页按钮，勿编造 |
| GitHub 404 | 标红 / 不可点 |
| 简介启发式错误 | 页脚注明来源为公开字段/README 抽取 |

## 不要做的

- 不要把 repo owner 自动显示成报名者 GitHub（除非 `identity_confidence=explicit`）
- 不要暗示官方录取
- 不要把 bot 排行帖当成报名作品
- 不要把 README 里任意链接都标成「官网」而不经启发式过滤
