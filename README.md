# DeepSeek Harness Early Access Applicants Archive

> **This is a community-maintained archive. It is not affiliated with DeepSeek.**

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
| Projects (rows / unique URLs) | Linked from replies + reports | **733 / 712** |
| Explicit GitHub username | Only when text states it | **608** |
| GitHub metrics | `gh` REST snapshot | **725** ok · **8** 404 |

Prefer `data/applicants.json` → `dataset.normalized_counts` over prose numbers.

GitHub metrics are **point-in-time** (`captured_at`). This archive does **not** auto-refresh. Re-running full X conversation search costs real API credits (~$0.005/post).

### Offline rebuild (no X API; GitHub metadata via `gh` only, no clone)

```sh
node scripts/build-archive.mjs
node scripts/enrich-github-repos.mjs   # base metrics if new repos
node scripts/enrich-github-deep.mjs    # languages / readme excerpt / release / fork (no git clone)
node scripts/offline-enhance.mjs       # confidence fields + indexes + anomalies
node scripts/offline-finalize.mjs      # leaderboards + CSV
npm run validate
```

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

- **112** applicants have projects but no *explicit* GitHub id in text (see review queue; owner ≠ identity).
- **129** have no representative project row (cheers / profile-only / no link).
- **8** GitHub 404 repos; **~159** projects still `unclassified`.
- Stars/language/`pushed_at` are snapshot values only.

## License

Unless a source file states otherwise, the repository content is provided under the [MIT License](LICENSE). See the source notes before redistributing the original research reports.
