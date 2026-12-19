export interface HolidaySource {
  url: string;
  publisher: string;
  retrieved_at: string;
  note?: string;
}

export interface HolidayRecord {
  date: string;
  observanceId: string;
  names: { en: string; [lang: string]: string };
  category:
    | "public-holiday"
    | "bank-holiday"
    | "restricted"
    | "regional"
    | "school"
    | "cultural";
  regions: string[] | "national";
  status: "confirmed" | "expected" | "unverified";
  observed: boolean;
  sources: HolidaySource[];
}

export interface RegionRecord {
  id: string;
  names: { en: string; [lang: string]: string };
  parent: string | null;
  iso_3166_2?: string;
  timezone: string;
}

export interface GetHolidaysOptions {
  region: string;
  year: number;
  category?: HolidayRecord["category"];
  baseUrl?: string;
}

const DEFAULT_BASE_URL =
  "https://GirinathCE.github.io/open-civic-calendar/api/v1";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function listRegions(
  baseUrl: string = DEFAULT_BASE_URL
): Promise<RegionRecord[]> {
  const data = await fetchJson<{ regions: RegionRecord[] }>(
    `${baseUrl}/regions.json`
  );
  return data.regions;
}

export async function getHolidays(
  options: GetHolidaysOptions
): Promise<HolidayRecord[]> {
  const { region, year, category, baseUrl = DEFAULT_BASE_URL } = options;
  const data = await fetchJson<{ holidays: HolidayRecord[] }>(
    `${baseUrl}/${year}/regions/${region}.json`
  );
  if (!category) return data.holidays;
  return data.holidays.filter((
git add .
git commit -m "feat: add v0.1.0 SDK package and GitHub Pages workflow"
git push@'
export interface HolidaySource {
  url: string;
  publisher: string;
  retrieved_at: string;
  note?: string;
}

export interface HolidayRecord {
  date: string;
  observanceId: string;
  names: { en: string; [lang: string]: string };
  category:
    | "public-holiday"
    | "bank-holiday"
    | "restricted"
    | "regional"
    | "school"
    | "cultural";
  regions: string[] | "national";
  status: "confirmed" | "expected" | "unverified";
  observed: boolean;
  sources: HolidaySource[];
}

export interface RegionRecord {
  id: string;
  names: { en: string; [lang: string]: string };
  parent: string | null;
  iso_3166_2?: string;
  timezone: string;
}

export interface GetHolidaysOptions {
  region: string;
  year: number;
  category?: HolidayRecord["category"];
  baseUrl?: string;
}

const DEFAULT_BASE_URL =
  "https://GirinathCE.github.io/open-civic-calendar/api/v1";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function listRegions(
  baseUrl: string = DEFAULT_BASE_URL
): Promise<RegionRecord[]> {
  const data = await fetchJson<{ regions: RegionRecord[] }>(
    `${baseUrl}/regions.json`
  );
  return data.regions;
}

export async function getHolidays(
  options: GetHolidaysOptions
): Promise<HolidayRecord[]> {
  const { region, year, category, baseUrl = DEFAULT_BASE_URL } = options;
  const data = await fetchJson<{ holidays: HolidayRecord[] }>(
    `${baseUrl}/${year}/regions/${region}.json`
  );
  if (!category) return data.holidays;
  return data.holidays.filter((h) => h.category === category);
}

export async function isHoliday(
  date: string,
  region: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<boolean> {
  const year = Number(date.slice(0, 4));
  const holidays = await getHolidays({ region, year, baseUrl });
  return holidays.some((h) => h.date === date);
}

export async function nextHoliday(
  date: string,
  region: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<HolidayRecord | null> {
  const year = Number(date.slice(0, 4));
  const currentYear = await getHolidays({ region, year, baseUrl });
  const upcoming = currentYear.find((h) => h.date > date);
  if (upcoming) return upcoming;

  try {
    const nextYear = await getHolidays({ region, year: year + 1, baseUrl });
    return nextYear[0] ?? null;
  } catch {
    return null;
  }
}
