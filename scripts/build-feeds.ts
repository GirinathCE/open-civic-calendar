import { readBankData, bankEvents } from './banks.js'
import './validate.js'
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import {
  ObservanceSchema,
  RegionSchema,
  buildIcsCalendar,
  resolveObservanceForYear,
  type CalendarEvent,
  type Observance,
  type Region,
} from "../packages/core/src/index.js";

const ROOT = process.cwd();
const REGIONS_DIR = path.join(ROOT, "data", "regions");
const OBSERVANCES_DIR = path.join(ROOT, "data", "observances");
const OUT_DIR = path.join(ROOT, "dist", "site", "feeds");
const YEARS = [2026, 2027];

function readYamlDir<T>(dir: string, parseFn: (data: unknown) => T): T[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"))
    .sort()
    .map((file) => parseFn(parse(fs.readFileSync(path.join(dir, file), "utf8"))));
}

function writeFeed(filename: string, content: string): void {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, filename), content, "utf8");
}

const regions: Region[] = readYamlDir(REGIONS_DIR, (d) => RegionSchema.parse(d));
const observances: Observance[] = readYamlDir(OBSERVANCES_DIR, (d) =>
  ObservanceSchema.parse(d)
);

for (const region of regions) {
  const regionEvents: CalendarEvent[] = [];

  for (const year of YEARS) {
    for (const obs of observances) {
      const matches =
        obs.scope === "national" || obs.scope.includes(region.id);
      if (!matches) continue;

      const occ = resolveObservanceForYear(obs, year);
      if (!occ) continue;

      regionEvents.push({ occurrence: occ, observance: obs });
    }
  }

  regionEvents.sort((a, b) => a.occurrence.date.localeCompare(b.occurrence.date));

  writeFeed(
    `${region.id}.ics`,
    buildIcsCalendar(`${region.names.en} Civic Calendar`, regionEvents)
  );

  const categories = ['public-holiday','bank-holiday','restricted','regional','school','cultural'];
  for (const category of categories) {
    const filtered = regionEvents.filter(
      (e) => e.observance.category === category
    );
    writeFeed(
      `${region.id}-${category}.ics`,
      buildIcsCalendar(
        `${region.names.en} - ${category}`,
        filtered
      )
    );
  }
}

const banks = readBankData(regions.map(r=>r.id));
fs.mkdirSync(path.join(OUT_DIR, 'banks'), {recursive:true});
for (const office of banks.offices) {
  const events = banks.schedules.filter(s=>s.office===office.id)
    .flatMap(s=>bankEvents([...s.holidays,...banks.weekends],s.year));
  writeFeed('banks/'+office.id+'.ics', buildIcsCalendar(office.name+' - Bank holidays',events));
}
console.log(`Built .ics feeds at ${OUT_DIR}`);
