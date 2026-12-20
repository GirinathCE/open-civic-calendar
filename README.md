# Open Civic Calendar • India edition

Standalone candidate for Girinath R's open-civic-calendar. The archive contains a complete buildable distribution adapted from the public project's generator interfaces. It is a separate working copy. Compare against main before integrating. Preserve existing community files, licenses, unmerged work and any additional reviewed data. Do not combine duplicate observance IDs.

## Start on Windows

Extract the archive. Open dist/site/index.html directly for the offline explorer, or run the following in PowerShell from the folder containing package.json. Use Node 22 and pnpm 9.15.0.

```powershell
pnpm.cmd install --frozen-lockfile
if ($LASTEXITCODE -eq 0) { pnpm.cmd build }
if ($LASTEXITCODE -eq 0) { Start-Process .\dist\site\index.html }
```

The build runs validation, strict type checks, Vitest, JSON generation, ICS generation, offline HTML assembly, SDK bundling and artifact checks. Build the API before the feeds. Start releases from a clean checkout to avoid stale files. Generated folders are excluded from Git.

## Coverage and interpretation

See COVERAGE.md for the 2026 and 2027 snapshot. India plus 28 states and eight union territories use Asia/Kolkata. IN-CG, IN-OD, IN-TS and IN-UK use updated ISO codes. English and Tamil display labels are provided. Check names with local speakers before an official release.

National dates are Republic Day, Independence Day and Gandhi Jayanti. Regional dates may only apply to a specific institution or district. Read the note before using an event. The 2026 Tamil Nadu entries refer to the court calendar, and Puducherry Pongal covers Puducherry and Karaikal. The 2027 Tamil Nadu schedule includes a bank-only entry and two events on 15 August. Weekend entries do not imply substitute leave. The observed flag means present on the listed date. A published schedule may be amended.

The data is partial and cannot determine business days, school attendance, branch closures or payroll obligations. No local entries means unknown local coverage. National dates are included once per jurisdiction. The all-India aggregate holidays.json includes regional entries from every jurisdiction. Use regions/in.json for national-only results. IDs for explicit regional records include their source year.

## API and SDK

GitHub Pages serves the content of dist/site. Relative paths include api/v1/meta.json, api/v1/regions.json, api/v1/observances/in-republic-day.json, api/v1/2027/regions/in-tn.json and feeds/in-tn.ics. Each region has one all-years feed and six category feeds. Empty categories have no events.

The SDK is a local build with no runtime dependencies. Save this as example.mjs in the root. Start a static server in another terminal with `python -m http.server 8080 --bind 127.0.0.1 --directory dist/site` and run `node example.mjs`.

```js
import { getHolidays, listRegions, nextHoliday, isHoliday } from './packages/sdk/dist/index.js'
const baseUrl = 'http://127.0.0.1:8080'
console.log(await listRegions(baseUrl))
console.log(await getHolidays({year:2027,region:'in-tn',baseUrl}))
console.log(await isHoliday('2027-01-15','in-tn',baseUrl))
console.log(await nextHoliday('2026-12-31','in',baseUrl))
```

The default URL targets the existing public Pages project and will only reflect this edition after deployment. isHoliday includes all recorded categories. nextHoliday searches strictly after a date through 2027. null means no matching record in coverage.

## Adding dates

Use a new data/observances/<id>.yaml following a nearby record. Cite the exact official notice, issuer, ISO retrieval date, affected jurisdiction and applicability. Use quoted year and civil date for explicit rules. Check amended notifications, overlaps, category and the Tamil translation manually. URL checks enforce HTTPS and government domain patterns. Human review verifies content and authority. Never infer a local date by copying another state or year.

## Deployment

Prepare a review branch from GirinathCE/open-civic-calendar, reconcile files and review changes before merging. Preserve the existing license and project governance. Enable GitHub Actions in Pages settings. The included workflow checks pull requests and deploys main only. No npm publishing or automatic commits are configured.
