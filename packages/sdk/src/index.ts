export interface CivicEvent {
  id: string;
  date: string;
  names: Record<string, string>;
  category: string;
  scope: "national" | string[];
  status: string;
}

export interface CalendarClientOptions {
  baseUrl?: string;
}

const DEFAULT_BASE_URL = "https://girinathce.github.io/open-civic-calendar";

export class CivicCalendarClient {
  private readonly baseUrl: string;

  constructor(options: CalendarClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  }

  async getHolidays(region: string, year: number): Promise<CivicEvent[]> {
    const url = `${this.baseUrl}/api/v1/${region}/${year}.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch holidays (${res.status} ${res.statusText}) from ${url}`);
    }
    return (await res.json()) as CivicEvent[];
  }

  getIcsUrl(region: string, year: number): string {
    return `${this.baseUrl}/api/v1/${region}/${year}.ics`;
  }
}