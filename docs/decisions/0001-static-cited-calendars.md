# ADR 0001 — Static civic and bank calendars

Accepted 2026-12-20.

All data is validated from source-cited YAML at build time. GitHub Actions publishes JSON and ICS through GitHub Pages. The SDK uses native fetch and has no runtime dependencies.

Indian civic dates and RBI regional-office bank schedules remain separate. The RBI matrix date legend can combine occasions across offices; generic bank holiday labels and the original date legend prevent unsupported assignments. Unavailable schedules must be explicit. No empty schedule establishes that a date is a working day.

Changes require official citations and human review. Source documents remain subject to their own terms. The project's original code and documentation use MIT, consistent with the existing SDK license.
