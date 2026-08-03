# Projects Index

Projects are evidence attached to developer records, not the primary entity of this archive. The canonical relationship is:

```text
applicants.json -> applicants[] -> representative_projects[]
```

`data/projects.json` is a convenience index for reverse searches such as “which developers submitted projects categorized as `skills`?”. Its `author` field contains an event-local `developer_id` based on the recorded respondent; it does not certify repository ownership.

The index also separates narrative-only mentions under `unlinked_project_mentions`. Those entries are useful context but must not be treated as confirmed applicant relationships.

See [data-schema.md](../docs/data-schema.md) for field definitions and [methodology.md](../docs/methodology.md) for the extraction boundaries.
