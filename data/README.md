# Machine-Readable Data

Read `applicants.json` first. Its `applicants` array is the canonical developer-centric dataset. Each developer owns a list of `representative_projects`; the project index is intentionally secondary.

`projects.json` supports reverse lookups by project name or category. Always follow `developer_id` back to `applicants.json` before making an author claim. The `unlinked_project_mentions` and `unresolved_submissions` collections preserve uncertainty instead of guessing.

Each project may include `github_metrics` (schema ≥ 1.1.0): stars, `created_at`, `pushed_at`, language, and the GitHub description at `captured_at`. Refresh with `scripts/enrich-github-repos.mjs`.

See [the schema](../docs/data-schema.md) and [the methodology](../docs/methodology.md) before using the data for analysis.
