# Open Civic Calendar

Automated, schema-validated civic holiday data for India (in) and Tamil Nadu (in-tn), published as static JSON API endpoints, RFC 5545 .ics calendar feeds, and a lightweight TypeScript SDK.

## Live Endpoints

Replace <region> (e.g., in, in-tn) and <year> (e.g., 2026):

- JSON API: https://girinathce.github.io/open-civic-calendar/api/v1/<region>/<year>.json
- ICS Feed: https://girinathce.github.io/open-civic-calendar/api/v1/<region>/<year>.ics

## SDK Usage (@open-civic-calendar/sdk)

ts
import { CivicCalendarClient } from "@open-civic-calendar/sdk";

const client = new CivicCalendarClient();
const holidays = await client.getHolidays("in-tn", 2026);
console.log(holidays);

const icsUrl = client.getIcsUrl("in-tn", 2026);
console.log("Subscribe:", icsUrl);


## Adding a Holiday Observance

1. Create a UTF-8 (no BOM) .yaml file inside data/observances/.
2. Set scope to either "national" or a YAML array of region codes (e.g., ["in-tn"]).
3. Validate and run tests locally:

bash
pnpm install
pnpm validate
pnpm test
