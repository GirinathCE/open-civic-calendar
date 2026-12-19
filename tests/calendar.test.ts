import { describe, it, expect } from "vitest";
import {
  resolveObservanceForYear,
  buildIcsCalendar,
  type Observance,
} from "../packages/core/src/index.ts";

const sampleFixed: Observance = {
  id: "in-republic-day",
  names: { en: "Republic Day", ta: "குடியரசு தினம்" },
  category: "public-holiday",
  scope: "national",
  rule: { type: "fixed", month: 1, day: 26 },
  status: "confirmed",
  sources: [
    {
      url: "https://www.india.gov.in/",
      publisher: "Government of India",
      retrieved_at: "2026-12-19",
    },
  ],
};

describe("core rule engine", () => {
  it("resolves fixed dates for a given year", () => {
    const occ = resolveObservanceForYear(sampleFixed, 2026);
    expect(occ).toEqual({
      date: "2026-01-26",
      status: "confirmed",
      observed: true,
    });
  });

  it("builds valid RFC 5545 VCALENDAR output", () => {
    const occ = resolveObservanceForYear(sampleFixed, 2026)!;
    const ics = buildIcsCalendar("Test Calendar", [
      { occurrence: occ, observance: sampleFixed },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20260126");
    expect(ics).toContain("SUMMARY:Republic Day");
    expect(ics).toContain("END:VCALENDAR");
  });
});