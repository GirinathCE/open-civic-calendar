import { readBankData, bankEvents, bankPayload } from './banks.js'
import './validate.js'
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import {
  ObservanceSchema,
  RegionSchema,
  resolveObservanceForYear,
  type Observance,
  type Region,
} from "../packages/core/src/index.js";

const ROOT = process.cwd();
const REGIONS_DIR = path.join(ROOT, "data", "regions");
const OBSERVANCES_DIR = path.join(ROOT, "data", "observances");
const OUT_DIR = path.join(ROOT, "dist", "site", "api", "v1");

const YEARS = [2026, 2027];
const DATA_VERSION = "0.2.0";

function readYamlDir<T>(dir: string, parseFn: (data: unknown) => T): T[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"))
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      return parseFn(parse(raw));
    });
}

function writeJson(relPath: string, payload: unknown): void {
  const fullPath = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
}

const regions: Region[] = readYamlDir(REGIONS_DIR, (d) =>
  RegionSchema.parse(d)
);
const observances: Observance[] = readYamlDir(OBSERVANCES_DIR, (d) =>
  ObservanceSchema.parse(d)
);

writeJson("regions.json", { regions });

for (const obs of observances) {
  writeJson(path.join("observances", `${obs.id}.json`), obs);
}

const coverage: Record<string, { total: number; regions: string[] }> = {};
const uniqueSources = new Set<string>();
for (const obs of observances) {
  for (const src of obs.sources) uniqueSources.add(src.url);
}

const counts = new Map(regions.map(r => [r.id, [] as number[]]));
for (const year of YEARS) {
  const occurrences = observances
    .map((obs) => {
      const occ = resolveObservanceForYear(obs, year);
      if (!occ) return null;
      return {
        date: occ.date,
        observanceId: obs.id,
        names: obs.names,
        category: obs.category,
        regions: obs.scope,
        status: occ.status,
        observed: occ.observed,
        sources: obs.sources,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  writeJson(path.join(String(year), "holidays.json"), {
    year,
    count: occurrences.length,
    holidays: occurrences,
  });

  for (const region of regions) {
    const regionHolidays = occurrences.filter(
      (h) =>
        h.regions === "national" ||
        (Array.isArray(h.regions) && h.regions.includes(region.id))
    );
    const localCount = regionHolidays.filter(h => h.regions !== "national").length;
    counts.get(region.id)!.push(localCount);
    writeJson(
      path.join(String(year), "regions", `${region.id}.json`),
      {
        year,
        partial:true,
        localCount,
        region: region.id,
        timezone: region.timezone,
        count: regionHolidays.length,
        holidays: regionHolidays,
      }
    );
  }

  coverage[String(year)] = {
    total: occurrences.length,
    regions: regions.map((r) => r.id),
  };
}

const banks = readBankData(regions.map(r=>r.id));
const bankMatrixCount = banks.schedules.reduce((n,s)=>n+s.holidays.length,0);
writeJson("bank-offices.json", { offices: banks.offices, partial: true, years: YEARS });
for (const schedule of banks.schedules) {
  const events = bankEvents([...schedule.holidays, ...banks.weekends], schedule.year);
  writeJson(path.join(String(schedule.year), "banks", schedule.office + ".json"), {
    year: schedule.year, office: schedule.office, name: schedule.name, region: schedule.region,
    timezone: "Asia/Kolkata", partial: true, count: events.length,
    matrixCount: schedule.holidays.length, matrixAvailable: schedule.holidays.length > 0, source: schedule.source, holidays: bankPayload(events)
  });
}
for (const h of [...banks.schedules.flatMap(s=>s.holidays), ...banks.weekends]) {
  for (const source of h.sources) uniqueSources.add(source.url);
  writeJson(path.join("observances", h.id+".json"), h);
}

writeJson("meta.json", {
  version: DATA_VERSION,
  generatedAt: new Date().toISOString(),
  coverage,
  partial:true,
  sourceCount: uniqueSources.size,
  regionCount: regions.length,
  observanceCount: observances.length,
  bankOfficeCount: banks.offices.length,
  bankMatrixCount,
  bankWeekendCount: banks.weekends.length,
});

console.log(`Built static API at ${OUT_DIR}`);

const coveragePath = path.join(ROOT, "COVERAGE.md");
const markdown = fs.readFileSync(coveragePath, "utf8").replaceAll("\r\n", "\n");
const table = [
  ["Region", "Code", ...YEARS.map(y => y + " local")],
  ["---", "---", ...YEARS.map(() => "---:")],
  ...regions.filter(r => r.id !== "in").map(r => [r.names.en, r.id, ...counts.get(r.id)!]),
].map(row => "| " + row.join(" | ") + " |").join("\n");
const block = /^\| Region \|[^\n]*(?:\n\|[^\n]+)*/m;
if (!block.test(markdown)) throw new Error("Missing coverage table");
fs.writeFileSync(coveragePath, markdown.replace(block, () => table));
