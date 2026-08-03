# Completeness — snapshot `2026-08-03-manual`

## Pipeline

1. Frozen research Markdown (appendix baseline)
2. X API Recent Search **once** → 1081 replies (`raw-data/x/`)
3. Offline `t.co` expand (no X credits)
4. `gh` metrics snapshot
5. `offline-complete` + `offline-finalize`

## Counts

| Metric | Value |
|--------|------:|
| X replies raw | 1081 |
| Developers | 769 |
| With projects | 640 |
| Project rows | 733 |
| Unique repo URLs | 712 |
| Explicit `github_username` | 608 |
| Metrics ok | 725 |
| Metrics 404 | 8 |
| DeepSeek-native (heuristic) | 49 |
| Review: missing GH id (has project) | 112 |
| Review: no project | 129 |
| Developer pages | 769 (0 orphan) |
| Bad project→developer links | 0 |

## Consistency

See `docs/analysis/consistency-check.json`.

## Cost

One full Recent Search of ~1081 posts can exhaust ~$5 at ~$0.005/post-read. Do not re-crawl without budget. Offline finalize does not call X.