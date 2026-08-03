# DeepSeek Harness Early Access Applicants Archive

> **This is a community-maintained archive. It is not affiliated with DeepSeek.**

Source repository: <https://github.com/Octo-o-o-o/deepseek-harness-applicants>

[![validate](https://github.com/Octo-o-o-o/deepseek-harness-applicants/actions/workflows/validate.yml/badge.svg)](https://github.com/Octo-o-o-o/deepseek-harness-applicants/actions/workflows/validate.yml)

This repository records developer profiles from the DeepSeek Harness Early Access recruitment event. The event asked developers working on open-source Agent Harness projects to reply with an X identity, a GitHub ID, and a representative open-source work.

The archive is deliberately **developer-centric**:

```text
Developer
├── X profile
├── GitHub profile (when explicitly identified in the source)
├── Background
└── Representative projects
```

Projects are evidence attached to a developer record. They are not the primary entities, and a repository owner is not automatically treated as the person who replied.

## Background

The source event produced a wide snapshot of the Agent Harness ecosystem: coding agents, orchestration runtimes, skills, memory layers, desktop clients, research tools, and adjacent projects. This repository turns the available local research notes into a stable, reviewable archive that people and AI systems can read without reconstructing relationships from prose.

## Data Scope (snapshot `2026-08-03-manual`)

| Layer | Source | Scale (this snapshot) |
|-------|--------|----------------------:|
| X replies | X API Recent Search once + offline `t.co` expand | **1081** |
| Developers | Normalized applicants | **769** |
| Projects (rows / unique URLs) | Linked from replies + reports | **726 / 712** |
| Explicit GitHub username | Only when text states it | **608** |
| GitHub metrics | `gh` REST snapshot | **718** rows ok · **8** 404 |

Prefer `data/applicants.json` → `dataset.normalized_counts` over prose numbers.

**Counting semantics:** "project rows" counts every developer→project attachment
(726); "unique URLs" counts distinct repositories (712). "Metrics ok" is counted
per attachment row (718), which equals 704 unique repositories with a live
snapshot. All counts are derived from `data/applicants.json` /
`data/projects.json`, never from prose.

GitHub metrics are **point-in-time** (`captured_at`). This archive does **not** auto-refresh. Re-running full X conversation search costs real API credits (~$0.005/post).

### Offline rebuild (no X API; GitHub metadata via `gh` only, no clone)

```sh
npm run build            # Layer 0 → Layer 1 → developer pages
npm run enrich           # base GitHub metrics, only for repos missing from the snapshot
npm run enrich:deep      # languages / README excerpt / release / fork (no git clone)
npm run offline          # completion + confidence fields + finalize (no network)
npm run prep-showcase    # showcase JSON package
npm run validate         # cross-layer consistency checks
npm test                 # archive regression tests
```

There is also a single-command `npm run refresh` that runs the whole chain in
order. The GitHub enrichment steps are cache-aware: with the current snapshot
they make zero API calls. Full details per script: [scripts/README.md](scripts/README.md).

## How To Use

1. **Canonical data:** `data/applicants.json`
2. **Tables / BI:** `exports/*.csv`
3. **Human reading:** `developers/` and `docs/analysis/`
4. **AI analysis:** upload the repo and require the assistant to treat `null` / `unverified` / missing GitHub id as unknown — never invent identity from repo owner alone.

## Schema At A Glance

`data/applicants.json` is an object with `dataset`, `applicants`, and `unresolved_submissions`. Each item in `applicants` has `developer_id`, `x_username`, optional identity fields, `background`, `representative_projects`, `notes`, and `source`. `data/projects.json` contains the secondary `projects` index and `unlinked_project_mentions`; its `developer_id` points back to the applicant record rather than asserting repository ownership.

## Quick Navigation

**Data**

- [Applicants (canonical)](data/applicants.json)
- [Projects index](data/projects.json)
- [Developer profiles](developers/README.md)
- [CSV exports](exports/README.md)

**Showcase (for UI)**

- [Showcase data package](showcase/README.md)
- [Showcase readiness notes](docs/SHOWCASE-READY.md)

**Analysis (offline)**

- [Ecosystem report (中文)](docs/analysis/ecosystem-report.md)
- [Leaderboards](docs/analysis/leaderboards.md)
- [Review queues](docs/analysis/review-queues.md)
- [Analysis index](docs/analysis/README.md)

**Standards**

- [Data schema](docs/data-schema.md)
- [Archive standard](docs/archive-standard.md)
- [Methodology](docs/methodology.md)
- [X API scheme B](docs/x-api-scheme-B.md)
- [Credentials / rate limits](docs/credentials-decision.md)
- [Contributing](CONTRIBUTING.md)

## Repository Layout

```text
data/applicants.json       Canonical developer-first records
data/projects.json         Auxiliary project index
developers/                One page per developer
exports/                   CSV for spreadsheets
docs/analysis/             Ecosystem report, leaderboards, review queues
raw-data/x/                Frozen reply dump + crawl state
raw-data/github/           GitHub metrics snapshot
scripts/                   Build / enrich / offline finalize
```

## Status

Point-in-time community archive — **not** an official DeepSeek directory and **not** a live catalog.

Known residual gaps (intentional / honest):

- **111** applicants have projects but no *explicit* GitHub id in text (see review queue; owner ≠ identity).
- **130** have no representative project row (cheers / profile-only / no link).
- **8** GitHub 404 repos; **8** projects still `unclassified`.
- Stars/language/`pushed_at` are snapshot values only.

## License

Unless a source file states otherwise, the repository content is provided under the [MIT License](LICENSE). See the source notes before redistributing the original research reports.
