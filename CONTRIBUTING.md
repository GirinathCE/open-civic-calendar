# Contributing to open-civic-calendar

Thank you for helping keep civic calendar data accurate and source-cited.

## Golden Rule: Every Date Needs a Source
We never accept dates from memory or blogs without an authoritative citation (official government gazette, DoPT notice, RBI holiday matrix, or state government order PDF).

## How to Submit a Data Correction or New Region
1. Fork the repository and create a branch (e.g., `data/in-tn-pongal-2027`).
2. Edit or add YAML files under `data/regions/` or `data/observances/`.
3. Include at least one `sources` entry with `url`, `publisher`, and `retrieved_at` (`YYYY-MM-DD`).
4. Run `pnpm validate` and `pnpm test` locally.
5. Open a pull request using the PR template checklist.
