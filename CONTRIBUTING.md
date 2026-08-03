# Contributing

Thank you for helping maintain the archive. Contributions should improve traceability and readability without changing the developer-first model.

## Data Rules

1. Treat `data/applicants.json` as the canonical dataset. A developer is the top-level record; projects belong inside `representative_projects`.
2. Preserve the exact X handle from the supplied source. Merge records only when the source gives the same handle; do not guess that two aliases are the same person.
3. Fill `github_username` only when the source explicitly maps the X identity to that GitHub identity. A repository owner is not proof of authorship.
4. Use `null` for unknown facts and `unverified` for a source-listed item that could not be confirmed in the source report. Do not silently delete uncertainty.
5. Mutable metrics (stars, forks, language, push times) belong only under `github_metrics` with a `captured_at` timestamp. Never present them as live without re-running the snapshot scripts.
6. Every new fact needs a `source` reference containing the local document, section, and line (or another stable local reference).

## Recommended Workflow

1. Prefer updating sources (`raw-data/x/replies.json` or the frozen Markdown) then regenerating:

   ```sh
   npm run build            # records + developer pages
   npm run enrich           # base GitHub metrics for uncached repos (needs `gh`)
   npm run enrich:deep      # deep GitHub fields (no git clone)
   npm run offline          # completion + confidence + finalize
   npm run prep-showcase    # showcase package
   npm run check            # validate + tests
   ```

   The whole chain is also available as `npm run refresh`. With the current
   snapshot the GitHub steps are cache-aware and make zero API calls.

2. Or edit `data/applicants.json` first, then the matching file under `developers/` and the auxiliary `data/projects.json`.
3. Run validation and tests before committing:

   ```sh
   npm run check
   ```

4. Explain any count change and include the source citation.

## Scope

This repository is a static community archive. It is not a scraper, crawler, bot, data-collection service, or DeepSeek product. Do not add network-fetching code or silently refresh external metrics. Future data refreshes should be proposed as a separate, reviewed change with an identified source snapshot.
