# Open Civic Calendar · India

[Live calendar](https://girinathce.github.io/open-civic-calendar/) · [JSON API metadata](https://girinathce.github.io/open-civic-calendar/api/v1/meta.json) · [npm SDK](https://www.npmjs.com/package/@girinath6228/open-civic-calendar-sdk) · [Coverage](COVERAGE.md)

A free, source-cited, static civic holiday API and calendar project for India, maintained by Girinath R. Designed for developers who need traceable holiday data for scheduling and calendars. Covers all 28 states and eight union territories as region choices, plus RBI regional bank offices, with partial verified schedules for 2026 and 2027.

- English and Tamil names with cited official notices.
- Static JSON and all-day ICS feeds.
- Zero-runtime-dependency TypeScript SDK.
- Schema validation, CI and GitHub Pages deployment.

## Use the SDK

The existing published SDK is version 0.1.2. Version 0.2.0 is prepared in this repository and adds the RBI bank helpers; install 0.2.0 after publication.

```sh
npm install @girinath6228/open-civic-calendar-sdk
```

```ts
import { CivicCalendarClient } from '@girinath6228/open-civic-calendar-sdk'
const client = new CivicCalendarClient()
const dates = await client.getHolidays('in-tn', 2027)
console.log(dates)
```

See the [SDK package guide](packages/sdk/README.md) for the 0.2.0 functions and bank examples.

## Build locally

Install Node.js 22 and pnpm 9.15.0. From a clean checkout in PowerShell:

```powershell
pnpm.cmd install --frozen-lockfile
if ($LASTEXITCODE -eq 0) { pnpm.cmd build }
if ($LASTEXITCODE -eq 0) { Start-Process .\dist\site\index.html }
```

The build validates data, checks types, runs unit tests, builds JSON and calendar feeds, assembles the offline explorer, bundles the SDK and checks generated artifacts. The website is deployed from main by GitHub Actions.

## Coverage and interpretation

See [the coverage table](COVERAGE.md) for the 2026 and 2027 snapshot. India plus 28 states and eight union territories use Asia/Kolkata. IN-CG, IN-OD, IN-TS and IN-UK use updated ISO codes. English and Tamil display labels are provided. Check names with local speakers before an official release.

National dates are Republic Day, Independence Day and Gandhi Jayanti. Regional dates may only apply to a specific institution or district. Read the note before using an event. Tamil Nadu uses state holiday orders for both years. April 1 is bank-only. Puducherry Pongal covers Puducherry and Karaikal. The 2027 Tamil Nadu schedule includes a bank-only entry and two events on 15 August. Weekend entries do not imply substitute leave. The observed flag means present on the listed date. A published schedule may be amended.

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

## RBI bank holiday calendars

The website's calendar selector switches between civic holidays and RBI office-based bank holidays. The RBI matrix was queried for each month of 2026 and 2027 on 20 December 2026. It has 34 office rows, and 2027 has gaps. Data is stored separately from civic observances so office-level bank closures are not presented as statewide public holidays.

- [List RBI offices](https://girinathce.github.io/open-civic-calendar/api/v1/bank-offices.json) — office IDs and associated regions.
- [Chennai bank holidays for 2026](https://girinathce.github.io/open-civic-calendar/api/v1/2026/banks/chennai.json) — example year-specific bank calendar.
- [Chennai bank calendar feed](https://girinathce.github.io/open-civic-calendar/feeds/banks/chennai.ics) — both years.
- The JSON contains one record per matrix date and second/fourth Saturday records calculated from the RBI policy. Coincident dates can have separate records. The matrix date legend is preserved in source notes. Generic bank holiday titles avoid misattributing a festival to an office.
- matrixAvailable: false means no office-specific matrix dates were listed. Seven offices have this status in 2027. Even a positive count is partial. Sundays, unscheduled closures, alternate branch hours and subsequent official amendments are outside this snapshot. Check the RBI matrix and your branch.
- The existing civic SDK and region feeds remain independent. Bank endpoints can be consumed using native fetch.

## Adding dates

Use a new data/observances/<id>.yaml following a nearby record. Cite the exact official notice, issuer, ISO retrieval date, affected jurisdiction and applicability. Use quoted year and civil date for explicit rules. Check amended notifications, overlaps, category and the Tamil translation manually. URL checks enforce HTTPS and government domain patterns, with an exact URL-path exception for the official Gujarat Secondary and Higher Secondary Education Board copy of the state notification. Human review verifies content and authority. Never infer a local date by copying another state or year.

## Deployment

Prepare a review branch from GirinathCE/open-civic-calendar, reconcile files and review changes before merging. Preserve the existing license and project governance. Enable GitHub Actions in Pages settings. The included workflow checks pull requests and deploys main only. No npm publishing or automatic commits are configured.

## License

Original project software and documentation use [MIT](LICENSE), consistent with the published SDK. Official source documents are governed by their own terms.
