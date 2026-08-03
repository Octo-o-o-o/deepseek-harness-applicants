# Data Schema

`schema_version` is currently `1.3.0`. JSON is the canonical representation; Markdown pages are a presentation layer generated from the same records.

## Version notes

- **1.1+** `github_metrics` snapshot (stars, dates, language, description).
- **1.2** reply merge + offline pages.
- **1.3** intent/identity confidence; project role/relevance; deep GitHub metadata **without clone** (`languages_top`, `readme_excerpt`, `latest_release`, `owner_type`, `fork`, …) via `gh api` only.

## `data/applicants.json`

The root object contains `dataset`, `applicants`, and `unresolved_submissions`.

### Applicant record

| Field | Type | Meaning |
|---|---|---|
| `developer_id` | string | Stable event-local identifier. The initial archive uses `x:<handle>`. |
| `x_username` | string | X handle exactly as recorded, without `@`. |
| `github_username` | string or `null` | Filled only for an explicit source mapping. |
| `github_profile_url` | string or `null` | Profile URL corresponding to an explicit GitHub mapping. |
| `name` | string or `null` | Name stated in the source. |
| `bio` | string or `null` | Bio stated in the personal-profile table. |
| `background` | string or `null` | Short source-derived context, not an external biography. |
| `representative_projects` | array | Projects attached to this developer. |
| `notes` | array | Identity or data-quality notes. |
| `source` | object | Provenance for the developer record. |

Each `representative_projects` item contains `name`, `github_url`, `description`, `category`, and `source`. An item may also contain `status: "unverified"` when the source explicitly marks the repository as unresolved.

Optional `github_metrics` (schema ≥ 1.1.0):

| Field | Type | Meaning |
|---|---|---|
| `status` | string | `ok`, `not_found`, or `error` |
| `captured_at` | string | ISO timestamp of the GitHub API snapshot |
| `stargazers_count` | number | Stars at capture time |
| `forks_count` | number | Forks at capture time |
| `created_at` | string | Repository creation time (ISO) |
| `pushed_at` | string | Last push time (ISO) |
| `updated_at` | string | Last metadata update (ISO) |
| `language` | string or null | Primary language |
| `description` | string or null | GitHub-side description |
| `owner_login` | string | Repository owner login (not proof of applicant identity) |
| `topics` | array | GitHub topics |
| `license` | string or null | SPDX id when present |
| `homepage` | string or null | Project homepage |
| `owner_type` | string or null | `User` or `Organization` |
| `fork` | boolean | Whether the repo is a fork |
| `parent` | string or null | Parent full_name if fork |
| `size_kb` | number or null | GitHub-reported repo size (KB), not a local clone |
| `languages_top` | array or null | `[{language, bytes, pct}, …]` from `/languages` |
| `latest_release` | object or null | `{tag_name, name, published_at, …}` if any |
| `readme_excerpt` | string or null | Truncated README text via Contents API (not a git clone) |
| `watchers_count` / `open_issues_count` | number or null | Extra repo counters |

### Applicant confidence fields (schema ≥ 1.3.0)

| Field | Meaning |
|---|---|
| `intent` | `strong_application` / `application` / `profile_only` / `interest_only` / `noise_or_comment` / `bot` / `unknown` |
| `intent_confidence` | `high` / `medium` / `low` |
| `identity_confidence` | `explicit` / `mapped` / `unconfirmed` / `bot` |
| `identity_basis` | Why identity was filled (e.g. `github_id_in_reply`) |
| `application_excerpt` | Short reply excerpt |

### Project role fields (schema ≥ 1.3.0)

| Field | Meaning |
|---|---|
| `project_role` | `likely_owner` / `org_repo` / `org_repo_submitter` / `self_reported_contributor` / `non_owner_link` / `fork` / `unknown` |
| `harness_relevance` | `high` / `medium` / `low_weak_tie` / `unclear` |
| `deepseek_native` | Heuristic boolean from name/description/topics/readme |

### Root-level exceptions

`unresolved_submissions` retains source-listed repository URLs that cannot be safely attached to a developer record. These records have `developer_id: null` and `status: "unverified"`.

## `data/projects.json`

This file is an auxiliary reverse index, not the canonical relationship model. The `projects` array contains:

| Field | Type | Meaning |
|---|---|---|
| `project_name` | string | Source repository label, normally `owner/repository`. |
| `author` | string | Event-local respondent reference, normally the same `developer_id`; it does not assert repository ownership. |
| `developer_id` | string | Link back to `applicants[].developer_id`. |
| `github` | string | Source GitHub URL. |
| `description` | string or `null` | Cleaned source excerpt; `null` means no description was present. |
| `category` | string | Conservative source-derived category. |
| `category_confidence` | string | `source_explicit`, `source_keyword`, or `unclassified`. |
| `source` | object | Local provenance. |

`unlinked_project_mentions` contains projects mentioned in narrative sections without an unambiguous respondent mapping. They are intentionally not promoted to developer records.

## Categories

The controlled vocabulary is intentionally broad: `agent-harness`, `agent-orchestration`, `agent-client`, `agent-workspace`, `coding-agent`, `creative-tools`, `developer-tools`, `domain-application`, `education`, `infrastructure`, `memory-context`, `research-evaluation`, `research-tools`, `security-governance`, `skills`, `tooling-automation`, `other`, and `unclassified`.

Categories are analysis aids, not claims about project ownership or quality. `unclassified` is preferable to an unsupported guess.

## Nulls And Confidence

- `null` means the local source does not state the value.
- `unverified` means the local source states an item but also records a verification problem.
- `unlinked_project_mentions` means the project is present in the source but the developer relationship is not safe to infer.

AI systems should preserve these distinctions when answering questions.
