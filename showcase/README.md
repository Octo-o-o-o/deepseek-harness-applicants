# Showcase data package

Point-in-time snapshot: `2026-08-03-manual`  
Prepared: 2026-08-03T06:33:28.636Z

## Files for frontend / demo

| File | Use |
|------|-----|
| [data/stats.json](./data/stats.json) | KPI cards, charts, residual gaps |
| [data/featured-projects.json](./data/featured-projects.json) | Hero / featured grid (~80) |
| [data/projects.json](./data/projects.json) | Full project catalog for filters |
| [data/developers.json](./data/developers.json) | Developer list + excerpts |

Canonical source of truth remains `../data/applicants.json`. These files are **derived views** for presentation.

## Suggested UI sections

1. Hero KPIs from `stats.totals`
2. Category / language charts from `stats.category_stats` / `language_stats`
3. Featured projects grid
4. DeepSeek-native filter (`deepseek_native: true`)
5. Developer directory with intent badge
6. Footer disclaimer from `stats.disclaimer`

## Residual gaps (honest)

See `stats.residual_gaps` — do not invent GitHub identities for missing ids.
