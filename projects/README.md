# 项目索引

项目是挂在开发者记录下的证据，不是本档案的主要实体。权威关系是：

```text
applicants.json -> applicants[] -> representative_projects[]
```

`data/projects.json` 是方便反查的索引（例如“哪些开发者提交了 `skills` 分类的项目”）。它的 `author` 字段是活动内 `developer_id`，基于记录的回复者，**不**证明仓库所有权。

索引还把仅出现在叙事中的提及单独放在 `unlinked_project_mentions`。这些条目是上下文参考，不能当作已确认的报名关系。

字段定义见 [docs/data-schema.md](../docs/data-schema.md)，抽取边界见 [docs/methodology.md](../docs/methodology.md)。
