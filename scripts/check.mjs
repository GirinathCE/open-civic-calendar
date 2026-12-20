import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const read=p=>readFileSync('dist/site/'+p,'utf8')
const data=p=>JSON.parse(read('api/v1/'+p+'.json'))
const {regions}=data('regions')
assert.equal(regions.filter(r=>r.kind==='state').length,28)
assert.equal(regions.filter(r=>r.kind==='union-territory').length,8)
for(const {id} of regions){
 const all=[]
 for(const y of [2026,2027]){
  const rows=data(y+'/regions/'+id)
  const expected=data(y+'/holidays').holidays.filter(h=>h.regions==='national'||h.regions.includes(id))
  assert.deepEqual(rows.holidays,expected)
  assert.equal(rows.count,expected.length)
  assert.equal(expected.filter(h=>h.regions==='national').length,3)
  if(id==='in-tn'&&y===2027){
   assert.equal(rows.count,24)
   assert.equal(expected.filter(h=>h.date==='2027-08-15').length,2)
  }
  if(id==='in-ga'||id==='in-dl'||(id==='in-kl'&&y===2026)){
   assert.equal(rows.count,id==='in-kl'?22:18)
   assert.equal(new Set(expected.map(h=>h.observanceId)).size,rows.count)
   if(id==='in-dl'&&y===2027)assert.equal(expected.filter(h=>h.date==='2027-08-15').length,2)
   if(y===2026)assert.equal(expected.find(h=>h.observanceId.includes('bakrid'))?.date,
     {'in-ga':'2026-05-28','in-dl':'2026-05-27','in-kl':'2026-05-27'}[id])
  }
  const added = {'in-ap':21,'in-jk':26,'in-ml':23}
  if(y===2026 && id in added){
   assert.equal(rows.localCount,added[id])
   assert.equal(new Set(expected.map(h=>h.observanceId)).size,rows.count)
   const on = md => expected.filter(h=>h.date==='2026-'+md)
   if(id==='in-ml'){
    assert.equal(on('05-27').length,0)
    assert.equal(on('05-28')[0].sources.length,2)
    for(const day of ['12-28','12-29','12-31'])assert.equal(on(day).length,1)
   }
   if(id==='in-jk'){
    for(const day of ['03-21','04-14','10-20'])assert.equal(on(day).length,2)
    for(const day of ['05-27','05-28'])assert.equal(on(day)[0].status,'expected')
    assert.equal(on('03-04').length,0)
   }
   if(id==='in-ap')assert.equal(on('03-19')[0].names.ta,'உகாதி')
  }
  if(y===2027 && ['in-ap','in-ml'].includes(id)){
   const ap=id==='in-ap'
   assert.equal(rows.localCount,ap?21:20)
   assert.equal(new Set(rows.holidays.map(h=>h.observanceId)).size,rows.count)
   const holi=rows.holidays.find(h=>h.observanceId===id+'-holi-2027')
   assert.equal(holi?.date,ap?'2027-03-22':'2027-03-23')
   assert.equal(rows.holidays.filter(h=>h.date==='2027-08-15').length,ap?2:1)
   if(ap)assert.equal(rows.holidays.find(h=>h.observanceId==='in-ap-milad-2027')?.status,'expected')
   else assert.equal(rows.holidays.filter(h=>h.date==='2027-06-22').length,0)
  }
  if(id==='in-hr'){
   assert.equal(rows.localCount,y===2026?18:17)
   assert.equal(new Set(rows.holidays.map(h=>h.date)).size,rows.count)
   const byDay = day=>rows.holidays.find(h=>h.date===y+'-'+day)
   if(y===2026){
    assert.equal(byDay('05-27'),undefined)
    assert.equal(byDay('05-28').sources.length,2)
    assert.equal(byDay('05-28').sources[0].url.includes('15990.pdf'),true)
   }else{
    assert.match(byDay('03-23').names.en,/Holi and Martyrs/)
    assert.equal(byDay('11-01').names.en,'Haryana Day')
    assert.equal(byDay('12-25'),undefined)
   }
  }
  assert.equal(rows.localCount,expected.length-3)
  assert.equal(new Set(expected.map(h=>h.observanceId)).size,rows.count)
  if(id==='in-tn'){
   assert.equal(rows.localCount,21)
   assert.deepEqual(expected.filter(h=>h.date===y+'-04-01').map(h=>h.category),['bank-holiday'])
  }
  if(['in-ld','in-an'].includes(id)&&y===2026){
   const sameDay=expected.filter(h=>h.date==='2026-08-26')
   assert.deepEqual(sameDay.map(h=>h.status).sort(),['confirmed','expected'])
  }
  if(id==='in-ld'&&y===2027)assert(!expected.some(h=>h.date==='2027-09-12'))
  all.push(...expected)
 }
 for(const c of ['','public-holiday','bank-holiday','restricted','regional','school','cultural']){
  const feed=read('feeds/'+id+(c?'-'+c:'')+'.ics')
  assert.equal(feed.match(/STATUS:TENTATIVE/g)?.length??0,all.filter(h=>(!c||h.category===c)&&h.status!=='confirmed').length)
  assert(feed.endsWith('END:VCALENDAR\r\n'))
  assert(feed.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
  assert.equal(feed.match(/BEGIN:VEVENT/g)?.length??0,all.filter(h=>!c||h.category===c).length)
 }
}
console.log('Verified 74 regional JSON files and 259 feeds')

const {offices}=data('bank-offices')
assert.equal(offices.length,34)
let matrices=0,empty2027=0
for(const office of offices){
 let all=[]
 for(const year of [2026,2027]){
  const file=data(year+'/banks/'+office.id)
  assert.equal(file.region,office.region)
  assert.equal(file.office,office.id)
  assert.equal(file.partial,true)
  assert.equal(file.matrixAvailable,file.matrixCount>0)
  assert.equal(file.holidays.length,file.matrixCount+24)
  assert.equal(new Set(file.holidays.map(h=>h.observanceId)).size,file.holidays.length)
  assert(file.holidays.every((h,i,a)=>h.category==='bank-holiday'&&h.sources.length&&(!i||a[i-1].date<=h.date)))
  const weekend=file.holidays.filter(h=>h.observanceId.startsWith('bank-saturday-'))
  assert.equal(weekend.length,24)
  for(const h of weekend){
    const day=new Date(h.date+'T00:00:00Z')
    assert.equal(day.getUTCDay(),6)
    assert([2,4].includes(Math.ceil(day.getUTCDate()/7)))
  }
  for(const h of file.holidays){
   const record=data('observances/'+h.observanceId)
   assert.equal(record.rule.dates[year],h.date)
   assert.deepEqual(record.sources,h.sources)
  }
  if(year===2027&&!file.matrixAvailable)empty2027++
  matrices+=file.matrixCount
  const civic=data(year+'/regions/'+office.region)
  assert(civic.holidays.every(h=>!h.observanceId.startsWith('bank-')))
  all.push(...file.holidays)
 }
 const feed=read('feeds/banks/'+office.id+'.ics')
 assert.equal(feed.match(/BEGIN:VEVENT/g)?.length??0,all.length)
 assert.equal(feed.match(/STATUS:TENTATIVE/g)?.length??0,all.filter(h=>h.status!=='confirmed').length)
 assert(feed.endsWith('END:VCALENDAR\r\n'))
 assert(feed.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
}
assert.equal(matrices,data('meta').bankMatrixCount)
assert.equal(empty2027,7)
assert.equal(data('meta').bankWeekendCount,48)
assert.equal(data('2026/banks/chennai').holidays.find(h=>h.date==='2026-04-01')?.names.en,'Annual closing of bank accounts')
assert.equal(data('2026/regions/in-mz').holidays.find(h=>h.observanceId.includes('bakrid'))?.date,'2026-05-28')
assert.equal(data('2026/regions/in-wb').holidays.find(h=>h.observanceId.includes('bakrid'))?.date,'2026-05-28')
assert.equal(data('2026/regions/in-as').holidays.find(h=>h.observanceId==='in-as-bihu-2026')?.date,'2026-04-14')
assert(data('2026/regions/in-sk').holidays.filter(h=>h.regions!=='national').every(h=>h.category==='bank-holiday'))
console.log('Verified 68 RBI office-year JSON files and 34 bank feeds')

const html=read('index.html')
const js=html.match(/<script>([\s\S]+)<\/script>/)[1]
class Element {
 constructor(){this.value='';this.children=[];this.textContent='';this.clicked=false}
 add(c){this.children.push(c)}
 append(c){this.children.push(c)}
 replaceChildren(){this.children=[]}
 click(){this.clicked=true}
}
const els=Object.fromEntries(['region','year','mode','region-label','list','status','heading','save','search','category','json-link','feed-link'].map(id=>[id,new Element()]))
els.year.value='2027';els.mode.value='civic'
let lastLink,blob
runInNewContext(js,{
 document:{getElementById:id=>els[id],createElement:tag=>{const e=new Element();if(tag==='a')lastLink=e;return e}},
 Option:function(text,value){this.text=text;this.value=value},
 URL:{createObjectURL:v=>{blob=v;return 'blob:example'},revokeObjectURL:()=>{}},
 Blob,setTimeout:fn=>fn(),Date,String,console
})
assert.equal(els.region.value,'in-tn')
assert.equal(els.region.children.length,37)
assert.equal(els.list.children.length,24)
els.mode.value='bank';els.mode.onchange()
assert.equal(els.region.children.length,34)
assert.equal(els.region.value,'chennai')
assert(els.status.textContent.includes('RBI Chennai office'))
els.region.value='mumbai';els.region.onchange()
assert(els.status.textContent.includes('No listed dates'))
assert.equal(els.list.children.length,24)
els.save.onclick()
assert.equal(lastLink.download,'bank-mumbai.ics')
assert(lastLink.clicked);assert(blob.size>0)
els.mode.value='civic';els.mode.onchange()
assert.equal(els.region.value,'in-tn');assert.equal(els.list.children.length,24)
els.search.value='Pongal';els.search.oninput()
assert(els.list.children.length>0&&els.list.children.length<24)
assert(els['json-link'].href.endsWith('/2027/regions/in-tn.json'))
els.search.value='';els.category.value='bank-holiday';els.category.onchange()
assert.equal(els.list.children.length,1)
console.log('Offline explorer switching and ICS download passed')
