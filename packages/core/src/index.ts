import { z } from "zod";
const id=z.string().regex(/^[a-z]+(?:-[a-z0-9]+)*$/)
const date=z.string().date()
const label=z.string().trim().min(1).regex(/^[^\r\n]+$/)

export const SourceSchema = z.object({
  url: z.string().url().refine(v=>{
    try {const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.pathname!=='/'&&(/(?:\.gov\.in|\.nic\.in|^www\.rbi\.org\.in)$/.test(u.hostname)||(u.hostname==="schoolreg.gseb.org"&&u.pathname==="/Instructions/general_holidays_2026.pdf"))} catch{return false}
  }),
  publisher: label,
  retrieved_at: date,
  note: z.string().optional(),
});

export const RegionSchema = z.object({
  id,
  names: z.object({ en: label, ta: label }).catchall(z.string()),
  parent: z.literal("in").nullable(),
  kind:z.enum(["state","country","union-territory"]),
  iso_3166_2: z.string().optional(),
  timezone: z.literal("Asia/Kolkata"),
});

export const ObservanceSchema = z.object({
  id,
  names: z.object({ en: label, ta: label }).catchall(z.string()),
  category: z.enum([
    "public-holiday",
    "bank-holiday",
    "restricted",
    "regional",
    "school",
    "cultural",
  ]),
  scope: z.union([z.literal("national"), z.array(id).min(1)]),
  rule: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("fixed"),
      month: z.number().int().min(1).max(12),
      day: z.number().int().min(1).max(31),
    }),
    z.object({
      type: z.literal("explicit"),
      dates: z.record(z.string().regex(/^20\d\d$/),date),
    }),
  ]),
  status: z.enum(["confirmed", "expected", "unverified"]).default("confirmed"),
  sources: z.array(SourceSchema).min(1),
}).strict().refine(({rule:r})=>r.type==="fixed"
  ? r.day<=new Date(Date.UTC(2000,r.month,0)).getUTCDate()
  : Object.keys(r.dates).length>0 && Object.entries(r.dates).every(([y,d])=>d.startsWith(y+"-")),
  "Invalid civil date or year key");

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
    if(!date.safeParse(`${year}-${m}-${d}`).success)return null;
    return {
      date: `${year}-${m}-${d}`,
      status: obs.status,
      observed: true,
    };
  }
  const explicit = obs.rule.dates[String(year)];
  if (!explicit) return null;
  return { date:explicit, status: obs.status, observed: true };
}


function escapeText(s:string){return s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')}
function fold(s:string){
  let out='',n=0
  for(const ch of s){
    const size=Buffer.byteLength(ch)
    if(n+size>75){out+='\r\n ';n=1}
    n+=size
    out+=ch
  }
  return out
}
export function buildIcsCalendar(name:string,events:CalendarEvent[]){
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Open Civic Calendar//India//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:'+escapeText(name)]
  for(const {occurrence:o,observance:h} of events){
    const end=new Date(o.date+'T00:00:00Z')
    end.setUTCDate(end.getUTCDate()+1)
    lines.push('BEGIN:VEVENT','UID:'+h.id+'-'+o.date.slice(0,4)+'@girinathce.github.io','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+o.date.replaceAll('-',''),'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replaceAll('-',''),
      'SUMMARY:'+escapeText(h.names.en+' / '+h.names.ta),'CATEGORIES:'+h.category,
      'DESCRIPTION:'+escapeText(h.sources.map(s=>[s.publisher,s.note,s.url].join(' ')).join('\n')),
      o.status==='confirmed'?'STATUS:CONFIRMED':'STATUS:TENTATIVE',
      'TRANSP:TRANSPARENT','END:VEVENT')
  }
  if(!events.length)lines.push('BEGIN:VTIMEZONE','TZID:Asia/Kolkata','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:+0530','TZOFFSETTO:+0530','END:STANDARD','END:VTIMEZONE')
  return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n')
}
