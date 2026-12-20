import {readFileSync} from 'node:fs'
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
