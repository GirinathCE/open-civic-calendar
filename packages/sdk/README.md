# Open Civic Calendar SDK

A source-cited holiday calendar client for India. It is designed for applications, scheduling tools and calendar subscribers. It has zero runtime dependencies and supports Node.js 22, modern browsers, TypeScript, ESM and CommonJS.

## Install

```sh
npm install @girinath6228/open-civic-calendar-sdk
```

Version 0.2.0 adds RBI office-based bank calendars. It uses the published GitHub Pages API; no API key is needed.

```ts
import { listRegions, getHolidays, isHoliday, listBankOffices, getBankHolidays, getBankIcsUrl } from '@girinath6228/open-civic-calendar-sdk'

console.log(await listRegions())
console.log(await getHolidays({ year: 2027, region: 'in-tn', category: 'public-holiday' }))
console.log(await isHoliday('2027-01-26', 'in-tn'))

console.log(await listBankOffices())
const bank = await getBankHolidays({ year: 2026, office: 'chennai' })
console.log(bank.matrixAvailable, bank.holidays)
console.log(getBankIcsUrl('chennai'))
```

Dates and schedules are partial and may be amended. A missing date does not establish a working day. Bank office records are independent of statewide civic holidays. Consult each official source and relevant local instructions before relying on dates.

[Website](https://girinathce.github.io/open-civic-calendar/) · [Source and coverage](https://github.com/GirinathCE/open-civic-calendar)
