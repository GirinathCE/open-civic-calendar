import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { RegionSchema, ObservanceSchema } from "../packages/core/src/index.ts";

function loadYamlDir(dir: string) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"))
    .map((file) => {
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      return { file, data: YAML.parse(raw) };
    });
}

let errors = 0;
const regionIds = new Set<string>();

console.log("Validating regions...");
for (const { file, data } of loadYamlDir("data/regions")) {
  const res = RegionSchema.safeParse(data);
  if (!res.success) {
    console.error(`Invalid region ${file}:`, res.error.format());
    errors++;
    continue;
  }
  if (regionIds.has(res.data.id)) {
    console.error(`Duplicate region id "${res.data.id}" in ${file}`);
    errors++;
  }
  regionIds.add(res.data.id);
}

console.log("Validating observances...");
const obsIds = new Set<string>();
for (const { file, data } of loadYamlDir("data/observances")) {
  const res = ObservanceSchema.safeParse(data);
  if (!res.success) {
    console.error(`Invalid observance ${file}:`, res.error.format());
    errors++;
    continue;
  }
  if (obsIds.has(res.data.id)) {
    console.error(`Duplicate observance id "${res.data.id}" in ${file}`);
    errors++;
  }
  obsIds.add(res.data.id);
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(`Validation passed: ${regionIds.size} regions, ${obsIds.size} observances.`);