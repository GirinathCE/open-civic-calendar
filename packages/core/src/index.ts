import { z } from "zod";

export const SourceSchema = z.object({
  url: z.string().url(),
  publisher: z.string().min(1),
  retrieved_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().optional(),
});

export const RegionSchema = z.object({
  id: z.string().min(2),
  names: z.object({ en: z.string().min(1) }).catchall(z.string()),
  parent: z.string().nullable(),
  iso_3166_2: z.string().optional(),
  timezone: z.string().min(1),
});

export const ObservanceSchema = z.object({
  id: z.string().min(2),
  names: z.object({ en: z.string().min(1) }).catchall(z.string()),
  category: z.enum([
    "public-holiday",
    "bank-holiday",
    "restricted",
    "regional",
    "school",
    "cultural",
  ]),
  scope: z.union([z.literal("national"), z.array(z.string().min(2))]),
  rule: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("fixed"),
      month: z.number().int().min(1).max(12),
      day: z.number().int().min(1).max(31),
    }),
    z.object({
      type: z.literal("explicit"),
      dates: z.record(z.string(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    }),
  ]),
  status: z.enum(["confirmed", "expected", "unverified"]).default("confirmed"),
  sources: z.array(SourceSchema).min(1),
});

export type Region = z.infer<typeof RegionSchema>;
export type Observance = z.infer<typeof ObservanceSchema>;

export interface Occurrence {
  date: string;
  status: Observance["status"];
  observed: boolean;
}

export interface CalendarEvent {
  occurrence: Occurrence;
  observance: Observance;
}

export function resolveObservanceForYear(
  obs: Observance,
  year: number
): Occurrence | null {
  if (obs.rule.type === "fixed") {
    const m = String(obs.rule.month).padStart(2, "0");
    const d = String(obs.rule.day).padStart(2, "0");
    return {
      date: `${year}-${m}-${d}`,
      status: obs.status,
      observed: true,
    };
  }
  const date = obs.rule.dates[String(year)];
  if (!date) return null;
  return { date, status: obs.status, observed: true };
}

export function buildIcsCalendar(
  calendarName: string,
  events: CalendarEvent[]
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//open-civic-calendar//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${calendarName}`,
  ];
  for (const { occurrence, observance } of events) {
    const dt = occurrence.date.replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${observance.id}-${occurrence.date}@open-civic-calendar`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${observance.names.en}`,
      `DESCRIPTION:${observance.category} (${occurrence.status})`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
