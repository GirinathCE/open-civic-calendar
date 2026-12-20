import fs from 'node:fs'
import { parse } from 'yaml'
import { z } from 'zod'
import { SourceSchema, ObservanceSchema, resolveObservanceForYear, type Observance, type CalendarEvent } from '../packages/core/src/index.js'

const YEARS = [2026, 2027] as const
const bank = ObservanceSchema.refine(h => h.category === 'bank-holiday' && h.rule.type === 'explicit' && h.sources.every(s => s.publisher === 'Reserve Bank of India'), 'Expected a source-cited RBI bank record')
const scheduleSchema = z.object({
  office: z.string().regex(/^[a-z]+(?:-[a-z]+)*$/),
  name: z.string().min(1),
  region: z.string().regex(/^in-[a-z]{2}$/),
  year: z.union([z.literal(2026), z.literal(2027)]),
  holidays: z.array(bank),
  source: SourceSchema,
}).strict()
type Schedule = z.infer<typeof scheduleSchema>

function read(file: string): unknown {
  const raw = fs.readFileSync(file, 'utf8')
  if (raw.charCodeAt(0) === 65279) throw Error('Unexpected BOM: ' + file)
  return parse(raw, { maxAliasCount: 0 })
}

export function readBankData(regionIds: string[]) {
  const ids = new Set<string>()
  const offices = new Map<string, { id: string; name: string; region: string; years: number[] }>()
  const schedules: Schedule[] = []
  function check(h: Observance, year: number, expectedRegion: string | 'national') {
    if (ids.has(h.id)) throw Error('Duplicate bank ID: ' + h.id)
    ids.add(h.id)
    if (h.rule.type !== 'explicit' || Object.keys(h.rule.dates).length !== 1 || !resolveObservanceForYear(h, year)) throw Error('Wrong bank year: ' + h.id)
    if (expectedRegion === 'national' ? h.scope !== 'national' : h.scope === 'national' || h.scope.length !== 1 || h.scope[0] !== expectedRegion) throw Error('Wrong bank scope: ' + h.id)
  }
  for (const file of fs.readdirSync('data/banks').filter(f => f.endsWith('.yaml')).sort()) {
    const s = scheduleSchema.parse(read('data/banks/' + file))
    if (file !== s.office + '-' + s.year + '.yaml' || !regionIds.includes(s.region)) throw Error('Wrong bank file or region: ' + file)
    const office = offices.get(s.office) ?? { id: s.office, name: s.name, region: s.region, years: [] }
    if (office.name !== s.name || office.region !== s.region || office.years.includes(s.year)) throw Error('Inconsistent office: ' + file)
    office.years.push(s.year)
    offices.set(s.office, office)
    const dates = new Set<string>()
    for (const h of s.holidays) {
      check(h, s.year, s.region)
      const date = resolveObservanceForYear(h, s.year)!.date
      if (dates.has(date) || h.id !== 'bank-' + s.office + '-' + date) throw Error('Incorrect or duplicate office date: ' + h.id)
      dates.add(date)
    }
    schedules.push(s)
  }
  const weekends = z.array(bank).parse(read('data/bank-weekends.yaml'))
  for (const h of weekends) {
    if (h.rule.type !== 'explicit') throw Error(h.id)
    const year = Number(Object.keys(h.rule.dates)[0])
    if (!YEARS.some(y => y === year)) throw Error(h.id)
    check(h, year, 'national')
    const date = resolveObservanceForYear(h, year)!.date
    const d = new Date(date + 'T00:00:00Z')
    if (d.getUTCDay() !== 6 || ![2,4].includes(Math.ceil(d.getUTCDate()/7)) || h.id !== 'bank-saturday-' + date) throw Error('Invalid Saturday: ' + date)
  }
  if (weekends.length !== 48) throw Error('Expected 48 second/fourth Saturdays')
  for (const o of offices.values()) if (o.years.length !== YEARS.length) throw Error('Incomplete office years: ' + o.id)
  return { offices: [...offices.values()], schedules, weekends }
}

export function bankEvents(holidays: Observance[], year: number): CalendarEvent[] {
  return holidays.flatMap(observance => {
    const occurrence = resolveObservanceForYear(observance, year)
    return occurrence ? [{ occurrence, observance }] : []
  }).sort((a,b) => a.occurrence.date.localeCompare(b.occurrence.date) || a.observance.id.localeCompare(b.observance.id))
}

export function bankPayload(events: CalendarEvent[]) {
  return events.map(({ occurrence, observance }) => ({
    date: occurrence.date, observanceId: observance.id, names: observance.names,
    category: observance.category, regions: observance.scope, status: occurrence.status,
    observed: occurrence.observed, sources: observance.sources,
  }))
}
