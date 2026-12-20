export interface HolidaySource {url:string;publisher:string;retrieved_at:string;note?:string}
export interface RegionRecord {id:string;names:Record<string,string>;kind:string;parent:string|null;timezone:string;iso_3166_2?:string}
export interface HolidayRecord {
 observanceId:string; date:string; names:Record<string,string>; category:string
 regions:'national'|string[]; status:string; sources:HolidaySource[];observed:boolean
}
export interface GetHolidaysOptions {year:number;region?:string;category?:string;baseUrl?:string}
export interface CalendarClientOptions {baseUrl?:string}
export type CivicEvent=HolidayRecord & {id:string;scope:HolidayRecord['regions']}
const root='https://girinathce.github.io/open-civic-calendar'
async function get<T>(path:string,base=root):Promise<T>{
 const r=await fetch(base.replace(/\/+$/,'')+'/api/v1/'+path+'.json')
 if(!r.ok)throw Error(path+' HTTP '+r.status)
 return r.json() as Promise<T>
}
export async function listRegions(baseUrl?:string){return (await get<{regions:RegionRecord[]}>('regions',baseUrl)).regions}
function regionId(r:string){
 if(!/^in(-[a-z]{2})?$/.test(r))throw RangeError('Invalid region')
 return r
}
export async function getHolidays({year,region,category,baseUrl}:GetHolidaysOptions){
 if(![2026,2027].includes(year))throw RangeError('Outside coverage')
 const data=await get<{holidays:HolidayRecord[]}>(year+'/'+(region===undefined?'holidays':'regions/'+regionId(region)),baseUrl)
 if(!Array.isArray(data.holidays))throw Error('Missing holidays')
 return data.holidays.filter(h=>!category||h.category===category)
}
function yearOf(d:string){
 if(!/^202[67]-\d\d-\d\d$/.test(d)||new Date(d).toISOString().slice(0,10)!==d)throw RangeError('Invalid or unsupported date')
 return Number(d.slice(0,4))
}
export async function isHoliday(date:string,region='in',baseUrl?:string){
 return (await getHolidays({year:yearOf(date),region,baseUrl})).some(h=>h.date===date)
}
export async function nextHoliday(after:string,region='in',baseUrl?:string){
 for(let year=yearOf(after);year<=2027;year++){
  const h=(await getHolidays({year,region,baseUrl})).find(h=>h.date>after)
  if(h)return h
 }
 return null
}
export class CivicCalendarClient {
 constructor(private options:CalendarClientOptions={}){}
 async getHolidays(region:string,year:number):Promise<CivicEvent[]>{
  return (await getHolidays({year,region,baseUrl:this.options.baseUrl})).map(h=>({...h,id:h.observanceId,scope:h.regions}))
 }
 getIcsUrl(region:string,_year?:number){return (this.options.baseUrl??root).replace(/\/+$/,'')+'/feeds/'+regionId(region)+'.ics'}
}
