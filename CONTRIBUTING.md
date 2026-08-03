# 贡献指南

感谢你帮助维护这份档案。贡献的目标是提升可追溯性和可读性，同时**不改变“开发者为中心”的数据模型**。

## 数据规则

1. `data/applicants.json` 是权威数据集。开发者是顶层记录，项目放在 `representative_projects` 内。
2. 严格保留来源中的 X 账号原文；只有来源给出相同账号时才合并记录，**不要猜测两个别名是同一个人**。
3. 只有来源显式把 X 身份映射到 GitHub 身份时才填写 `github_username`。仓库 owner 不是作者证明。
4. 未知事实用 `null`，来源提到但无法确认的用 `unverified`。不要悄悄删除不确定性。
5. 可变指标（Stars、Fork、语言、push 时间）只放在 `github_metrics` 里并带 `captured_at`。未经重新快照，不得把它们当作实时值展示。
6. 每条新事实都需要 `source` 引用（本地文档、章节、行号或其他稳定引用）。

## 推荐工作流

1. 优先更新来源层（`raw-data/x/replies.json` 或冻结的 Markdown），然后重新生成：

   ```sh
   npm run build            # 记录 + 开发者页
   npm run enrich           # 未缓存仓库的 GitHub 基础指标（需要 `gh`）
   npm run enrich:deep      # 深度 GitHub 字段（不 clone）
   npm run offline          # 补全 + 置信度 + 定稿
   npm run prep-showcase    # 展示包
   npm run check            # 校验 + 测试
   ```

   整条链也可用 `npm run refresh` 一条命令完成。当前快照下 GitHub 步骤有缓存保护，不会产生 API 调用。

2. 或者先改 `data/applicants.json`，再同步修改 `developers/` 下对应页面和辅助的 `data/projects.json`。
3. 提交前必须跑校验和测试：

   ```sh
   npm run check
   ```

4. 任何数量变化都要在提交说明中解释，并附来源引用。

## 范围

本仓库是静态社区档案，不是爬虫、抓取服务、数据收集服务或 DeepSeek 产品。不要添加联网抓取代码，也不要悄悄刷新外部指标。未来的数据刷新应作为独立的、经过评审的变更提交，并注明来源快照。
