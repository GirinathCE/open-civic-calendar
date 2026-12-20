import {it,expect,vi,afterEach} from 'vitest'
import {SourceSchema,ObservanceSchema,resolveObservanceForYear} from '../packages/core/src/index.js'
import {CivicCalendarClient,nextHoliday,isHoliday} from '../packages/sdk/src/index.js'
import {readFileSync} from 'node:fs'
import {parse} from 'yaml'
const h=ObservanceSchema.parse(parse(readFileSync('data/observances/in-republic-day.yaml','utf8')))
it('requires real dates, approved host suffix and nonempty evidence',()=>{
 for(const url of ['https://www.india.gov.in/','https://gov.in.example.org/list','http://test.gov.in/path','https://schoolreg.gseb.org/other.pdf'])
 expect(SourceSchema.safeParse({...h.sources[0],url}).success).toBe(false)
 expect(ObservanceSchema.safeParse({...h,sources:[]}).success).toBe(false)
 expect(ObservanceSchema.safeParse({...h,rule:{type:'explicit',dates:{2026:'2027-02-01'}}}).success).toBe(false)
})
it('skips leap day in non-leap years',()=>{
 const leap=ObservanceSchema.parse({...h,rule:{type:'fixed',month:2,day:29}})
 expect(resolveObservanceForYear(leap,2026)).toBeNull()
 expect(resolveObservanceForYear(leap,2028)?.date).toBe('2028-02-29')
})
afterEach(()=>{vi.unstubAllGlobals()})
it('queries by region and year, preserves the legacy SDK and rolls over',async()=>{
 const mock=vi.fn(async(url:string)=>Response.json({holidays:[{date:url.includes('2027')?'2027-01-26':'2026-01-26',observanceId:h.id,regions:'national'}]}))
 vi.stubGlobal('fetch',mock)
 const c=new CivicCalendarClient({baseUrl:'https://example.org/'})
 expect((await c.getHolidays('in-tn',2026))[0]).toMatchObject({id:h.id,scope:'national'})
 expect(mock).toHaveBeenCalledWith('https://example.org/api/v1/2026/regions/in-tn.json')
 expect(c.getIcsUrl('in-tn')).toBe('https://example.org/feeds/in-tn.ics')
 expect((await nextHoliday('2026-12-30'))?.date).toBe('2027-01-26')
 await expect(isHoliday('2026-02-29')).rejects.toThrow()
})

it('accepts the exact Gujarat Board notification URL',()=>{
 expect(SourceSchema.safeParse({...h.sources[0],url:'https://schoolreg.gseb.org/Instructions/general_holidays_2026.pdf'}).success).toBe(true)
})
