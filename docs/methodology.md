# Methodology And Limitations

## Frozen Inputs

The initial archive reads only these files already present in the repository:

- `deepseek-harness-内测回复开发者调研报告_utf8.md`, the primary structured report.
- `deepseek-harness-团建现场深度解说.md`, a contextual companion report with quoted replies and interpretation.

The first file names the recruitment post by Tianyi Cui and gives the event snapshot date as 2026-08-03. The second file was used as contextual corroboration; it was not used to invent additional developer records.

No network access, API query, crawler, scraper, MCP call, or external lookup was used during normalization.

## Normalization

1. Appendix A repository rows were parsed into project records while preserving the respondent handle in the same row.
2. Rows with the same exact X handle were merged into one developer record with multiple `representative_projects`.
3. Appendix B personal GitHub profiles were added as developer records with an empty project array, because the source did not attach a repository URL to those rows.
4. Two narrative mappings explicitly present in the report were retained: `firstintentdev` to `firstintent/ccteam` and `xicilion` to `xicilion/boxsh`.
5. Repository owners were not converted into GitHub identities unless the report explicitly made that mapping. Organization repositories therefore remain respondent-linked, not author-verified.
6. Descriptions were whitespace-normalized, Markdown escapes were removed, and replacement-character artifacts were dropped. Truncated source excerpts remain truncated; they are not completed from outside knowledge.
7. Categories were taken from explicit report sections where available, otherwise assigned by conservative keywords in the source excerpt. Unclear records remain `unclassified`.

## Count Reconciliation

The report narrative states 380 replies, 368 distinct users, and 292 users with a GitHub work. The appendices do not reproduce those totals exactly:

- Appendix A yields 258 repository rows and 223 distinct X handles.
- Appendix B yields 21 personal-profile rows with no overlap in X handles.
- The two explicit narrative mappings above produce 246 developers and 260 respondent-linked projects.
- Eleven other narrative project mentions have no safe respondent mapping and are kept under `unlinked_project_mentions`.
- The report lists five 404 repositories. All five remain in `unresolved_submissions`; the repository owner text is not used as an author mapping.

The reported totals are retained in `data/applicants.json` as `reported_source_counts`. The normalized totals are computed from actual records and should be used for machine analysis.

## GitHub Metrics Snapshot (schema ≥ 1.1.0)

Mutable metrics (stars, forks, language, `created_at`, `pushed_at`) are stored under each project's `github_metrics` object with an explicit `captured_at`. They are a versioned snapshot from the GitHub REST API (`gh api`), not live values. Re-run `scripts/enrich-github-repos.mjs` then `scripts/merge-github-metrics.mjs` / `scripts/rebuild-from-sources.mjs` to refresh.

The original report also mentions 17 respondents who supplied only a GitHub ID without a link. Partial recovery happens when live X replies or later sources make the identity relationship explicit; otherwise they remain unlisted.

## Live X Reply Crawl Limitations

See also [archive-standard.md](./archive-standard.md) and [credentials-decision.md](./credentials-decision.md).

Built-in X search tools return at most 10 posts per query. A full re-crawl of ~900 conversation replies therefore requires either:

1. Paginated windowed / `max_id` collection into `raw-data/x/replies.json` (slow; peak windows may still truncate), or
2. An authenticated X GraphQL / API dump (same approach as the frozen research report's Appendix D) — **required for near-100% A-raw**.

Guest GraphQL search was probed and returned HTTP 404 in this environment. Until a complete reply dump is ingested, normalized developer counts remain below the live reply counter on the original post.

GitHub metrics do **not** require additional user keys when `gh auth status` is logged in.

## Interpretation

This archive documents what was reported in one recruitment thread. It does not establish project ownership, endorsement, selection, acceptance, technical quality, or affiliation with DeepSeek. A project appearing in the archive means that the local source associated its URL with a reply or mentioned it in the event report.
