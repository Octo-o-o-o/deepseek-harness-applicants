# Scripts

This archive is built from frozen raw evidence by a deterministic, offline
pipeline. The canonical raw paths are:

```text
raw-data/x/replies.json              X replies (deduped by post id)
raw-data/x/replies-import.json       Raw API/browser export before merging
raw-data/github/repos-snapshot.json  GitHub REST snapshot + deep enrichment
data/applicants.json                 Canonical developer records
data/projects.json                   Reverse project index (derived)
developers/                          One rendered page per developer (derived)
exports/                             CSV exports (derived)
showcase/data/                       Frontend JSON package (derived)
```

## Canonical pipeline

Run everything with one command:

```sh
npm run refresh
```

It expands to:

| Step | Command | Network |
|------|---------|---------|
| 1. Rebuild records from raw replies | `npm run build` | no |
| 2. Base GitHub metrics (cache-aware) | `npm run enrich` | only for uncached repos |
| 3. Deep GitHub fields (languages/README/release) | `npm run enrich:deep` | only if not deep-enriched |
| 4. Completion + confidence + finalize | `npm run offline` | no |
| 5. Showcase package | `npm run prep-showcase` | no |
| 6. Validate + tests | `npm run check` | no |

With the current snapshot, steps 2–3 make zero API calls because every repo is
already cached; re-running the pipeline is safe and idempotent.

## Script roles

### Build / normalize

- `build-archive.mjs` — standard Layer 0 → Layer 1 → Layer 2 builder
  (reads `raw-data/x/replies.json`, optional GitHub snapshot, frozen Markdown;
  preserves previously known fields).
- `import-replies-A.mjs` — converts a parsed Appendix A into the reply store.
- `ingest-x-replies.mjs` — merges a JSON/JSONL batch into
  `raw-data/x/replies.json` (dedupe by post id).
- `rebuild-from-sources.mjs` — legacy incremental rebuild (kept for
  contributors who prefer editing sources directly).

### X ingestion (one-time, costs API credits)

- `fetch-x-replies-api.mjs` — X API Recent Search for the conversation
  (`raw-data/x/replies-import.json`). Re-running costs ~$0.005/post; avoid
  unless a new snapshot is intended.
- `browser-export-x-replies.js` — browser console helper for exporting replies
  without an API key (see `docs/export-x-replies-A.md`).

### GitHub enrichment

- `enrich-github-repos.mjs` — `gh api` base metrics for repos not already in
  the snapshot.
- `enrich-github-deep.mjs` — `gh api` languages / README excerpt / latest
  release / fork info; skips repos with `deep_enriched_at` unless `--force`.
- `merge-github-metrics.mjs` — legacy helper that merges the snapshot into
  `data/` (superseded by `offline-enhance.mjs`).

### Offline passes

- `offline-complete.mjs` — legacy backfill (explicit GitHub id extraction,
  empty description/category fill). Reports zero changes on a completed
  snapshot; kept as a safety pass.
- `offline-enhance.mjs` — intent/identity/role confidence, deep metric
  attachment, category pages, anomalies.
- `offline-finalize.mjs` — dedupe, projects index, analysis reports,
  leaderboards, review queues, CSV exports.
- `prep-showcase.mjs` — README-based description/category fill and the
  `showcase/data/*` package.

### Quality

- `validate-archive.mjs` — cross-layer consistency checks (shape, enums,
  counts, exports, showcase, pages).
- `tests/archive.test.mjs` — regression tests (see `npm test`).

## Rules of thumb

1. Never hand-edit `data/*` without updating the source layer.
2. Never promote `repo_owner_hint` / `owner_login` to `github_username`.
3. Never refresh mutable GitHub metrics silently; a refresh is a new snapshot.
4. After any change, run `npm run check` before committing.
